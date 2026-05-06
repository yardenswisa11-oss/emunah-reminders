import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders } from "jsr:@supabase/supabase-js@2/cors";

const SHOPIFY_API_VERSION = "2025-07";
const SHOPIFY_DOMAIN = "emunah-reminders-z5uo4.myshopify.com";

interface ProductInput {
  id?: string; // numeric id for update
  title: string;
  description?: string;
  price?: string;
  imageUrl?: string;
  status?: "active" | "draft";
}

const adminFetch = async (path: string, init: RequestInit = {}) => {
  const token = Deno.env.get("SHOPIFY_ACCESS_TOKEN");
  if (!token) throw new Error("Missing SHOPIFY_ACCESS_TOKEN");
  const url = `https://${SHOPIFY_DOMAIN}/admin/api/${SHOPIFY_API_VERSION}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      "X-Shopify-Access-Token": token,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
  const text = await res.text();
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    throw new Error(`Shopify ${res.status}: ${typeof data === "string" ? data : JSON.stringify(data)}`);
  }
  return data;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    // Auth: validate JWT and admin role
    const authHeader = req.headers.get("Authorization") || "";
    const jwt = authHeader.replace("Bearer ", "");
    if (!jwt) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: userData, error: userErr } = await supabase.auth.getUser(jwt);
    if (userErr || !userData.user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userData.user.id)
      .eq("role", "admin")
      .maybeSingle();
    if (!roleRow) return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const body = req.method === "GET" ? null : await req.json().catch(() => ({}));
    const action = (body?.action ?? new URL(req.url).searchParams.get("action") ?? "list") as string;

    if (action === "list") {
      const data = await adminFetch(`/products.json?limit=100`);
      return new Response(JSON.stringify(data), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action === "create") {
      const p = body.product as ProductInput;
      const productPayload: Record<string, unknown> = {
        title: p.title,
        body_html: p.description ?? "",
        status: p.status ?? "active",
        variants: [{ price: p.price ?? "0.00" }],
      };
      if (p.imageUrl) productPayload.images = [{ src: p.imageUrl }];
      const data = await adminFetch(`/products.json`, {
        method: "POST",
        body: JSON.stringify({ product: productPayload }),
      });
      return new Response(JSON.stringify(data), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action === "update") {
      const p = body.product as ProductInput;
      if (!p.id) throw new Error("Missing product id");
      const productPayload: Record<string, unknown> = {
        id: Number(p.id),
        title: p.title,
        body_html: p.description ?? "",
        status: p.status ?? "active",
      };
      // Update price requires variant id; fetch product first
      const existing = await adminFetch(`/products/${p.id}.json`) as { product: { variants: { id: number }[] } };
      if (p.price && existing.product.variants[0]) {
        await adminFetch(`/variants/${existing.product.variants[0].id}.json`, {
          method: "PUT",
          body: JSON.stringify({ variant: { id: existing.product.variants[0].id, price: p.price } }),
        });
      }
      if (p.imageUrl) {
        productPayload.images = [{ src: p.imageUrl }];
      }
      const data = await adminFetch(`/products/${p.id}.json`, {
        method: "PUT",
        body: JSON.stringify({ product: productPayload }),
      });
      return new Response(JSON.stringify(data), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action === "delete") {
      const id = body.id;
      if (!id) throw new Error("Missing product id");
      await adminFetch(`/products/${id}.json`, { method: "DELETE" });
      return new Response(JSON.stringify({ ok: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
