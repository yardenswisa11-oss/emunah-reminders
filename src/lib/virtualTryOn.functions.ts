import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, setResponseHeader } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { fittingEmailSchema } from "./fittingAccessStore";
import { clubTryOnSchema, fittingQuotaKey, requireFittingMailboxOwner, reserveFitting, resetFittingAsAdmin, runClubTryOn, tryOnDay, FITTING_DELIVERED, FITTING_RETRY, FITTING_STARTED } from "./virtualTryOn";

export const checkFittingClubAccess = createServerFn({ method: "POST" })
  .inputValidator(z.object({ email: fittingEmailSchema }).strict())
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const ip = getRequestHeader("cf-connecting-ip") ?? getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    const { fittingClubEligible } = await import("./fittingClub.server");
    return { eligible: await fittingClubEligible(data.email, ip) };
  });

export const generateClubTryOn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(clubTryOnSchema)
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { data: verified, error: verifyError } = await context.supabase.auth.getUser();
    requireFittingMailboxOwner(verifyError ? null : verified.user, context.claims, data.email);
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("שירות המדידה לא זמין כרגע.");
    const catalog = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      } },
    });
    // IP limits eligibility checks; the daily generation quota is per club email.
    const ip = getRequestHeader("cf-connecting-ip") ?? getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    const bucket = await fittingQuotaKey(data.email);
    const day = tryOnDay(new Date());
    const reservationId = crypto.randomUUID();
    let reserved: "first" | "retry" | null = null;
    // Privileged access is limited to promotional eligibility and quota writes.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { generateFittingImage } = await import("./virtualTryOn.server");
    const { fittingClubEligible } = await import("./fittingClub.server");
    return runClubTryOn(data, {
      isEligible: (email) => fittingClubEligible(email, ip),
      findProduct: async (id) => {
        const { data: product, error } = await catalog.from("products")
          .select("title,product_type,product_images(url,position)")
          .eq("id", id).eq("active", true).is("deleted_at", null).maybeSingle();
        if (error) throw new Error("לא ניתן לטעון את המטפחת כרגע. נסי שוב.");
        const image = product?.product_images.sort((a, b) => a.position - b.position)[0]?.url;
        if (!product || !image || !image.startsWith("https://")) return null;
        return { title: product.title, categories: product.product_type ?? [], image };
      },
      reserve: async () => {
        reserved = await reserveFitting({
          // The existing UNIQUE(user_id, usage_date) makes concurrent inserts atomic.
          start: async () => {
            const { error } = await supabaseAdmin.from("virtual_tryon_usage").insert({
              id: reservationId, user_id: bucket, usage_date: day, count: FITTING_STARTED,
            });
            if (error?.code === "23505") return false;
            if (error) throw new Error("לא ניתן להתחיל מדידה כרגע. נסי שוב מאוחר יותר.");
            return true;
          },
          claimRetry: async () => {
            const { data: rows, error } = await supabaseAdmin.from("virtual_tryon_usage")
              .update({ count: FITTING_RETRY }).eq("user_id", bucket).eq("usage_date", day)
              .eq("count", FITTING_STARTED).select("id");
            if (error) throw new Error("לא ניתן להתחיל מדידה כרגע. נסי שוב מאוחר יותר.");
            return rows.length > 0;
          },
        });
        return reserved !== null;
      },
      generate: (input, product) => generateFittingImage(input, product, async () => {
        // Generation never started: give the attempt back.
        const usage = supabaseAdmin.from("virtual_tryon_usage");
        const { error } = reserved === "retry"
          ? await usage.update({ count: FITTING_STARTED }).eq("user_id", bucket).eq("usage_date", day).eq("count", FITTING_RETRY)
          : await usage.delete().eq("id", reservationId).eq("user_id", bucket).eq("usage_date", day);
        if (error) console.error("Fitting reservation release failed", error.code);
      }, {
        // Keyed by scarf + tying style; a replaced catalog photo invalidates the stored text.
        read: async () => {
          const { data: row, error } = await supabaseAdmin.from("fitting_advice_cache").select("advice,image_url")
            .eq("product_id", input.productId).eq("tying_style", input.tyingStyle).maybeSingle();
          if (error) console.error("Fitting advice cache read failed", error.code);
          return row && row.image_url === product.image ? row.advice : null;
        },
        write: async (advice) => {
          const { error } = await supabaseAdmin.from("fitting_advice_cache").upsert({
            product_id: input.productId, tying_style: input.tyingStyle, image_url: product.image, advice,
          }, { onConflict: "product_id,tying_style" });
          if (error) console.error("Fitting advice cache write failed", error.code);
        },
      }),
    });
  });

// The browser reports that the picture arrived; only then is the first attempt final.
export const confirmFittingDelivered = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ email: fittingEmailSchema }).strict())
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { data: verified, error: verifyError } = await context.supabase.auth.getUser();
    requireFittingMailboxOwner(verifyError ? null : verified.user, context.claims, data.email);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("virtual_tryon_usage").update({ count: FITTING_DELIVERED })
      .eq("user_id", await fittingQuotaKey(data.email)).eq("usage_date", tryOnDay(new Date())).eq("count", FITTING_STARTED);
    if (error) console.error("Fitting delivery confirmation failed", error.code);
    return { ok: !error };
  });

// Admin screen: frees today's fitting for one email. The role is checked in the database, never by email.
export const resetFittingForEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ email: fittingEmailSchema }).strict())
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const cleared = await resetFittingAsAdmin({
      isAdmin: async () => {
        const { data: isAdmin, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
        return !error && isAdmin === true;
      },
      clear: async () => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: rows, error } = await supabaseAdmin.from("virtual_tryon_usage").delete()
          .eq("user_id", await fittingQuotaKey(data.email)).eq("usage_date", tryOnDay(new Date())).select("id");
        if (error) throw new Error("לא ניתן לאפס את המדידה כרגע. נסי שוב.");
        return rows.length > 0;
      },
    });
    return { cleared };
  });
