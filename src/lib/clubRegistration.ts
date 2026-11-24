import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { registerClub } from "./club.functions";

export const clubEmailSchema = z.string().trim().email().max(255).transform((email) => email.toLowerCase());

// Cloud Auth verifies ownership; typing an address alone never grants private access.
export async function requestClubAccess(email: string, mailingConsent = false) {
  const parsed = clubEmailSchema.safeParse(email);
  if (!parsed.success) throw new Error("נא להזין כתובת מייל תקינה");
  const { data: identity } = await supabase.auth.getUser();
  const user = identity?.user;
  if (user?.email_confirmed_at && user.email?.trim().toLowerCase() === parsed.data) {
    const { data: member, error: membershipError } = await supabase.rpc("am_i_club_member");
    if (membershipError) throw new Error("לא הצלחנו לבדוק את החברות במועדון. נסי שוב.");
    if (member === true) return "already-member" as const;
    if (!mailingConsent) throw new Error("יש לאשר קבלת דיוורים כדי להצטרף למועדון.");
    await registerClub({ data: { mailingConsent: true } });
    return "joined-member" as const;
  }
  if (!mailingConsent) throw new Error("יש לאשר קבלת דיוורים כדי להצטרף למועדון.");
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: `${window.location.origin}/club?mailing=${mailingConsent ? "yes" : "no"}`,
    },
  });
  if (error) {
    throw new Error(error.status === 429
      ? "אם כבר נרשמת למועדון, אין צורך להירשם שוב. לחצי על קישור האישור האחרון שקיבלת במייל כדי להיכנס. אם לא קיבלת קישור, המתיני מעט לפני בקשה נוספת."
      : "לא הצלחנו לשלוח את קישור האישור. נסי שוב בעוד רגע.");
  }
  return "verification-sent" as const;
}
// Existing-member login: email link only, no consent needed; membership is checked after verification.
export async function requestClubLogin(email: string) {
  const parsed = clubEmailSchema.safeParse(email);
  if (!parsed.success) throw new Error("נא להזין כתובת מייל תקינה");
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/club` },
  });
  if (error) {
    if (error.status === 429) throw new Error("כבר שלחנו לך קישור כניסה. לחצי על הקישור האחרון במייל, או המתיני מעט ונסי שוב.");
    throw new Error("לא מצאנו חשבון עם המייל הזה. אפשר להצטרף למועדון בלשונית ההצטרפות.");
  }
  return "login-sent" as const;
}
