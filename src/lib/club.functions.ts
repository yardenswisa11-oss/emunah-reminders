import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { clubMembershipSchema, confirmMembershipEmail } from "./clubConfirmation";

export const registerClub = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ mailingConsent: z.boolean().nullable() }))
  .handler(async ({ context, data }) => {
    const { data: verified, error: userError } = await context.supabase.auth.getUser();
    if (userError || !verified.user?.email || !verified.user.email_confirmed_at) throw new Error("יש לאשר את המייל לפני הצטרפות למועדון.");
    const email = verified.user.email.toLowerCase();
    const { data: joined, error } = await context.supabase.rpc("register_verified_club", data.mailingConsent === null ? {} : { _mailing_consent: data.mailingConsent });
    if (error) throw new Error(error.message.includes("CLUB_MAILING_CONSENT_REQUIRED") ? "יש לאשר קבלת דיוורים כדי להצטרף למועדון." : "לא הצלחנו להשלים את ההצטרפות למועדון.");
    const membership = clubMembershipSchema.parse(joined);
    const { data: coupon, error: couponError } = await context.supabase.rpc("ensure_my_club_coupon");
    if (couponError || !coupon) throw new Error("לא הצלחנו ליצור את הקופון האישי.");
    const emailStatus = await confirmMembershipEmail(membership, async () => {
      const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
      return sendTemplateEmail("club-confirmation", email, {
        templateData: { mailingConsent: membership.mailingConsent },
        idempotencyKey: `club-confirmation:${membership.id}`,
      });
    }, async () => {
      // Only privileged bookkeeping after the recipient is verified and membership created.
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error: updateError } = await supabaseAdmin.from("newsletter_subscribers")
        .update({ welcome_sent_at: new Date().toISOString() }).eq("id", membership.id).eq("email", email);
      if (updateError) throw updateError;
    });
    return { alreadyMember: membership.alreadyMember, mailingConsent: membership.mailingConsent, emailStatus, coupon };
  });