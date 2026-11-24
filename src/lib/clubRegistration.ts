import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const clubEmailSchema = z.string().trim().email().max(255).transform((email) => email.toLowerCase());

export async function completeClubRegistration() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user?.email || !data.user.email_confirmed_at) {
    throw new Error("יש לאשר את המייל באמצעות הקישור שנשלח אלייך.");
  }
  const { error: joinError } = await supabase.rpc("join_club", { _email: data.user.email, _source: "shop-email" });
  if (joinError) throw new Error("לא הצלחנו להשלים את ההצטרפות. נסי שוב.");
}

// Cloud Auth verifies ownership; typing an address alone never grants private access.
export async function requestClubAccess(email: string) {
  const parsed = clubEmailSchema.safeParse(email);
  if (!parsed.success) throw new Error("נא להזין כתובת מייל תקינה");
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: `${window.location.origin}/club`,
    },
  });
  if (error) {
    throw new Error(error.status === 429
      ? "נשלחו בקשות רבות מדי. המתיני מעט ונסי שוב."
      : "לא הצלחנו לשלוח את קישור האישור. נסי שוב בעוד רגע.");
  }
}