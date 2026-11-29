import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { clubDiscountEmailSchema } from "./clubDiscount";

// Public promotion lookup: returns only eligibility, never membership records,
// customer details, order history or a session. Database RPCs remain service-only.
export const checkFirstPurchaseClubDiscount = createServerFn({ method: "POST" })
  .inputValidator(z.object({ email: clubDiscountEmailSchema }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const ip = getRequestHeader("cf-connecting-ip") ?? getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`club-discount:${ip}`));
    const bucket = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
    const { data: allowed, error: limitError } = await supabaseAdmin.rpc("check_club_discount_request_limit", { _bucket: bucket });
    if (limitError || allowed !== true) throw new Error("לא ניתן לבדוק כרגע. נסי שוב בעוד כמה דקות.");
    const { data: eligible, error } = await supabaseAdmin.rpc("first_purchase_club_eligible", { _email: data.email });
    if (error) throw new Error("לא ניתן לבדוק את ההנחה כרגע. נסי שוב.");
    return { eligible: eligible === true };
  });