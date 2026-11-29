import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";

// Hosted authentication settings determine whether the code has 6–8 digits.
export const clubOtpSchema = z.string().trim().regex(/^\d{6,8}$/);

export async function verifyClubOtp(email: string, code: string) {
  const token = clubOtpSchema.parse(code);
  const { data, error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) throw error;
  if (!data.session || !data.user?.email_confirmed_at) throw new Error("Email verification required");
  return data.user;
}