import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const clubEmailSchema = z.string().trim().email().max(255).transform((email) => email.toLowerCase());

// Checkout verification does not enroll anyone or change mailing consent.
export async function requestCheckoutClubCode(email: string) {
  const parsed = clubEmailSchema.safeParse(email);
  if (!parsed.success) throw new Error("נא להזין כתובת מייל תקינה");
  const { error } = await supabase.auth.signInWithOtp({ email: parsed.data, options: {
    shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/checkout`,
  } });
  if (error) throw new Error("לא הצלחנו לשלוח קוד אימות. נסי שוב בעוד כמה דקות.");
  return parsed.data;
}

// Fitting verification authenticates an existing member's mailbox; it does not enroll anyone.
export async function requestFittingClubCode(email: string) {
  const parsed = clubEmailSchema.safeParse(email);
  if (!parsed.success) throw new Error("נא להזין כתובת מייל תקינה");
  const { error } = await supabase.auth.signInWithOtp({ email: parsed.data, options: {
    shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/shop-login`,
  } });
  if (error) throw new Error("לא הצלחנו לשלוח קוד אימות. נסי שוב בעוד כמה דקות.");
  return parsed.data;
}

// Requesting a code never creates membership or sends the welcome.
export async function requestClubAccess(email: string, mailingConsent = false) {
  const parsed = clubEmailSchema.safeParse(email);
  if (!parsed.success) throw new Error("נא להזין כתובת מייל תקינה");
  if (!mailingConsent) throw new Error("יש לאשר קבלת דיוורים כדי להצטרף למועדון.");
  const { error } = await supabase.auth.signInWithOtp({ email: parsed.data, options: {
    shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/club`,
  } });
  if (error) throw new Error("לא הצלחנו לשלוח קוד אימות. נסי שוב בעוד כמה דקות.");
  return parsed.data;
}
