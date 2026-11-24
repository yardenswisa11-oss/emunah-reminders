import { z } from "zod";
import { joinClubByEmail } from "./clubJoin.functions";

export const clubEmailSchema = z.string().trim().email().max(255).transform((email) => email.toLowerCase());

// Joins with email + mandatory mailing consent; the welcome email carries the member's personal coupon.
export async function requestClubAccess(email: string, mailingConsent = false) {
  const parsed = clubEmailSchema.safeParse(email);
  if (!parsed.success) throw new Error("נא להזין כתובת מייל תקינה");
  if (!mailingConsent) throw new Error("יש לאשר קבלת דיוורים כדי להצטרף למועדון.");
  const result = await joinClubByEmail({ data: { email: parsed.data, mailingConsent: true } });
  return result.alreadyMember ? ("already-member" as const) : ("joined-member" as const);
}
