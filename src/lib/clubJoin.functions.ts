import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { clubMembershipSchema, confirmMembershipEmail } from "./clubConfirmation";

// Public: the personal coupon is only ever delivered to the typed inbox, and the welcome is sent once per email.
export const joinClubByEmail = createServerFn({ method: "POST" })
  .validator(z.object({ email: z.string().trim().toLowerCase().email().max(255), mailingConsent: z.literal(true) }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: joined, error } = await supabaseAdmin.rpc("join_club_by_email", { _email: data.email, _mailing_consent: true });
    if (error) throw new Error("לא הצלחנו להשלים את ההצטרפות למועדון. נסי שוב.");
    const membership = clubMembershipSchema.extend({ coupon: z.string() }).parse(joined);
    const emailStatus = await confirmMembershipEmail(membership, async () => {
      const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
      return sendTemplateEmail("club-confirmation", data.email, {
        templateData: { coupon: membership.coupon },
        idempotencyKey: `club-welcome:${membership.id}:${Math.floor(Date.now() / 3_600_000)}`,
      });
    }, async () => {
      const { error: updateError } = await supabaseAdmin.from("newsletter_subscribers")
        .update({ welcome_sent_at: new Date().toISOString() }).eq("id", membership.id);
      if (updateError) throw updateError;
    });
    return { alreadyMember: membership.alreadyMember, emailStatus };
  });
