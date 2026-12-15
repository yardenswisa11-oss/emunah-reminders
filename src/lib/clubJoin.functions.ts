import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { clubMembershipSchema, confirmMembershipEmail, requireActiveClubMembership, requireVerifiedClubEmail, requireClubEmailCode } from "./clubConfirmation";

// Only a confirmed email owner can complete signup and receive the welcome.
export const joinClubByEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ email: z.string().trim().toLowerCase().email().max(255), mailingConsent: z.literal(true) }))
  .handler(async ({ data, context }) => {
    const { data: verified, error: verifyError } = await context.supabase.auth.getUser();
    requireVerifiedClubEmail(verifyError ? null : verified.user, data.email);
    requireClubEmailCode(context.claims);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: joined, error } = await supabaseAdmin.rpc("join_club_by_email", { _email: data.email, _mailing_consent: true });
    if (error) throw new Error("לא הצלחנו להשלים את ההצטרפות למועדון. נסי שוב.");
    const membership = clubMembershipSchema.parse(joined);
    // The anonymous RPC intentionally does not restore opted-out subscribers.
    const { data: subscriber, error: subscriberError } = await supabaseAdmin
      .from("newsletter_subscribers").select("unsubscribed_at").eq("id", membership.id).single();
    if (subscriberError) throw new Error("לא הצלחנו להשלים את ההצטרפות למועדון. נסי שוב.");
    requireActiveClubMembership(subscriber);
    const emailStatus = await confirmMembershipEmail(membership, async () => {
      const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
      return sendTemplateEmail("club-confirmation", data.email, {
        idempotencyKey: `club-welcome:${membership.id}:${Math.floor(Date.now() / 3_600_000)}`,
      });
    }, async () => {
      const { error: updateError } = await supabaseAdmin.from("newsletter_subscribers")
        .update({ welcome_sent_at: new Date().toISOString() }).eq("id", membership.id);
      if (updateError) throw updateError;
    });
    return { alreadyMember: membership.alreadyMember, emailStatus };
  });
