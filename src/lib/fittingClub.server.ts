export async function fittingClubEligible(email: string, ip: string): Promise<boolean> {
  // Only promotional eligibility is returned; no subscriber row or account session.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`fitting-club:${ip}`));
  const bucket = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const { data: allowed, error: limitError } = await supabaseAdmin.rpc("check_club_discount_request_limit", { _bucket: bucket });
  if (limitError || allowed !== true) throw new Error("לא ניתן לבדוק את הזכאות כרגע. נסי שוב בעוד כמה דקות.");
  const { data: eligible, error } = await supabaseAdmin.rpc("is_club_member", { _email: email });
  if (error) throw new Error("לא ניתן לבדוק את הזכאות כרגע. נסי שוב.");
  return eligible === true;
}