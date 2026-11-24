import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const clubEmailSchema = z.string().trim().email().max(255).transform((email) => email.toLowerCase());

// Cloud Auth verifies ownership; typing an address alone never grants private access.
export async function requestClubAccess(email: string, mailingConsent = false) {
  const parsed = clubEmailSchema.safeParse(email);
  if (!parsed.success) throw new Error("נא להזין כתובת מייל תקינה");
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: `${window.location.origin}/club?mailing=${mailingConsent ? "yes" : "no"}`,
    },
  });
  if (error) {
    throw new Error(error.status === 429
      ? "נשלחו בקשות רבות מדי. המתיני מעט ונסי שוב."
      : "לא הצלחנו לשלוח את קישור האישור. נסי שוב בעוד רגע.");
  }
}