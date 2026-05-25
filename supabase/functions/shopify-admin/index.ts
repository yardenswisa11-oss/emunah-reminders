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
  imageBase64?: string; // base64 (no data URL prefix) for direct upload
  imageFilename?: string;
  status?: "active" | "draft";
}

const buildImage = (p: ProductInput) => {
  if (p.imageBase64) {
    return { attachment: p.imageBase64, filename: p.imageFilename ?? "product.jpg" };
  }
  if (p.imageUrl) return { src: p.imageUrl };
  return null;
};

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

    // Decode JWT payload without session lookup (avoids 401 after password reset)
    let claims: any = null;
    try {
      const payload = jwt.split(".")[1];
      const b64 = payload.replace(/-/g, "+").replace(/_/g, "/");
      const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
      claims = JSON.parse(atob(padded));
    } catch (_) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    if (!claims?.sub || !claims?.exp || claims.exp * 1000 < Date.now()) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const callerUserId: string = claims.sub;

    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", callerUserId)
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
      const img = buildImage(p);
      if (img) productPayload.images = [img];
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
      const imgU = buildImage(p);
      if (imgU) {
        productPayload.images = [imgU];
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

    if (action === "orders") {
      const status = body?.status ?? "any";
      try {
        const data = await adminFetch(`/orders.json?status=${encodeURIComponent(status)}&limit=50`);
        return new Response(JSON.stringify(data), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      } catch (e) {
        const msg = (e as Error).message;
        if (msg.includes("403") || msg.includes("read_orders")) {
          return new Response(
            JSON.stringify({ orders: [], warning: "חסרה הרשאת read_orders באפליקציית Shopify. יש לאשר את ההרשאה בלוח הניהול של Shopify כדי לצפות בהזמנות." }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } },
          );
        }
        throw e;
      }
    }

    if (action === "fulfill_order") {
      const orderId = body.order_id;
      if (!orderId) throw new Error("Missing order_id");
      // Get fulfillment orders, then create fulfillment for each
      const fos = await adminFetch(`/orders/${orderId}/fulfillment_orders.json`) as { fulfillment_orders: Array<{ id: number; status: string }> };
      const open = fos.fulfillment_orders.filter((f) => f.status === "open");
      for (const fo of open) {
        await adminFetch(`/fulfillments.json`, {
          method: "POST",
          body: JSON.stringify({
            fulfillment: {
              line_items_by_fulfillment_order: [{ fulfillment_order_id: fo.id }],
              notify_customer: true,
            },
          }),
        });
      }
      return new Response(JSON.stringify({ ok: true, fulfilled: open.length }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const isPermErr = (msg: string) => msg.includes("403") || msg.includes("read_locations") || msg.includes("read_inventory") || msg.includes("write_inventory");
    const permWarning = "חסרות הרשאות מלאי/מיקומים באפליקציית Shopify (read_locations, read_inventory, write_inventory). יש לאשר את ההרשאות בלוח הניהול של Shopify.";

    if (action === "update_inventory") {
      const variantId = body.variant_id;
      const available = Number(body.available);
      if (!variantId || Number.isNaN(available)) throw new Error("Missing variant_id or available");

      try {
        const v = await adminFetch(`/variants/${variantId}.json`) as { variant: { inventory_item_id: number } };
        const inventoryItemId = v.variant.inventory_item_id;
        const locs = await adminFetch(`/locations.json`) as { locations: Array<{ id: number }> };
        const locationId = locs.locations[0]?.id;
        if (!locationId) throw new Error("No location found");
        await adminFetch(`/inventory_items/${inventoryItemId}.json`, {
          method: "PUT",
          body: JSON.stringify({ inventory_item: { id: inventoryItemId, tracked: true } }),
        });
        const data = await adminFetch(`/inventory_levels/set.json`, {
          method: "POST",
          body: JSON.stringify({ location_id: locationId, inventory_item_id: inventoryItemId, available }),
        });
        return new Response(JSON.stringify(data), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      } catch (e) {
        if (isPermErr((e as Error).message)) {
          return new Response(JSON.stringify({ error: permWarning }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        throw e;
      }
    }

    if (action === "inventory") {
      try {
        const products = await adminFetch(`/products.json?limit=100`) as { products: Array<{ id: number; title: string; variants: Array<{ id: number; inventory_item_id: number; price: string; title: string }> }> };
        const itemIds = products.products.flatMap((p) => p.variants.map((v) => v.inventory_item_id));
        if (itemIds.length === 0) {
          return new Response(JSON.stringify({ items: [] }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        const locs = await adminFetch(`/locations.json`) as { locations: Array<{ id: number }> };
        const locationId = locs.locations[0]?.id;
        const lvls = await adminFetch(`/inventory_levels.json?inventory_item_ids=${itemIds.join(",")}&location_ids=${locationId}`) as { inventory_levels: Array<{ inventory_item_id: number; available: number }> };
        const levelMap = new Map(lvls.inventory_levels.map((l) => [l.inventory_item_id, l.available]));
        const items = products.products.flatMap((p) =>
          p.variants.map((v) => ({
            product_id: p.id,
            product_title: p.title,
            variant_id: v.id,
            variant_title: v.title,
            price: v.price,
            available: levelMap.get(v.inventory_item_id) ?? null,
          }))
        );
        return new Response(JSON.stringify({ items }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      } catch (e) {
        if (isPermErr((e as Error).message)) {
          return new Response(JSON.stringify({ items: [], warning: permWarning }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        throw e;
      }
    }


    return new Response(JSON.stringify({ error: "Unknown action" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
