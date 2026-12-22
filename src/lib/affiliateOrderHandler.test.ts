import { readFileSync } from "node:fs";
import { transpileModule, ModuleKind, ScriptTarget } from "typescript";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import * as pricing from "../../supabase/functions/_shared/pricing";
import { resolveOrderAffiliate } from "../../supabase/functions/_shared/affiliateCoupon";
import { mayUseClubCoupon } from "../../supabase/functions/_shared/clubCoupon";
import { hasClubMailboxProof } from "../../supabase/functions/_shared/clubMailboxProof";
import { orderLinePhotoUrl } from "../../supabase/functions/_shared/variantPhoto";

const source = readFileSync("supabase/functions/place-order/index.ts", "utf8");
const compiled = transpileModule(source.replace(/^import .*$/gm, ""), { compilerOptions: { module: ModuleKind.ESNext, target: ScriptTarget.ES2022 } }).outputText;

// Run the real order handler against an isolated fake data client: never send
// mail, alter inventory, or create an order in the shop during these checks.
let existingOrder: { order_number: number; total: number } | null = null;
let requestKey: string | undefined;
async function submit(couponOwner: string | null, incomingLink: boolean, launchCoupon = false, volume = false, incomingCampaign?: string, incomingRef = "other") {
  let handler!: (request: Request) => Promise<Response>;
  const inserted: Record<string, unknown>[] = [];
  const sendMail = vi.fn().mockResolvedValue(undefined);
  const db = {
    from(table: string) {
      let action = "select";
      const filters: Record<string, unknown> = {};
      const q = {
        select() { return q; }, neq() { return q; }, in() { return q; }, limit() { return q; }, ilike() { return q; },
        eq(key: string, value: unknown) { filters[key] = value; return q; },
        insert(row: Record<string, unknown>) { action = "insert"; if (table === "orders") inserted.push(row); return q; },
        update() { action = "update"; return q; }, delete() { action = "delete"; return q; },
        maybeSingle() { return q; }, single() { return q; },
        then(resolve: (result: unknown) => unknown) {
          let data: unknown = null;
          if (table === "products") data = [{ id: "00000000-0000-4000-8000-000000000010", title: "scarf", price: 200, product_type: volume ? ["נפחים"] : ["מטפחות משולבות"], tags: [], active: true, deleted_at: null, product_images: [], product_variants: [] }];
          if (table === "shipping_settings") data = { flat_rate: 25, free_shipping_threshold: 450 };
          if (table === "discount_codes" && action === "select") data = { id: "code-id", code: "TOHAR", discount_scope: volume ? "launch_and_volume" : launchCoupon ? "launch_only" : "non_launch", percent_off: launchCoupon || volume ? 5 : 10, amount_off: null, min_order_amount: 0, first_order_only: false, affiliate_id: couponOwner, used_count: 0 };
          if (table === "affiliates") data = { id: filters["id"] ?? (filters["slug"] === "tohar" ? "tohar-owner" : "link-owner") };
          if (table === "orders" && action === "select" && filters["request_key"]) data = existingOrder;
          if (table === "orders" && action === "insert") data = { id: "order-id", order_number: 123 };
          return Promise.resolve({ data, error: null }).then(resolve);
        },
      };
      return q;
    },
    rpc: vi.fn().mockResolvedValue({ data: true, error: null }),
  };
  const bindings = { corsHeaders: {}, createClient: () => db, z, ...pricing, sendCustomerConfirmation: sendMail, sendOwnerOrderEmail: sendMail, mayUseClubCoupon, hasClubMailboxProof, orderLinePhotoUrl, resolveOrderAffiliate, Deno: { env: { get: () => "test-only" }, serve: (fn: typeof handler) => { handler = fn; } } };
  new Function(...Object.keys(bindings), compiled)(...Object.values(bindings));
  const response = await handler(new Request("https://test.invalid/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
    items: [{ product_id: "00000000-0000-4000-8000-000000000010", variant_id: "00000000-0000-4000-8000-000000000010::default", quantity: 1 }],
    customer: { name: "Test", email: "test@example.com", phone: "0500000000", address: "Test", city: "Test" },
    discount_code: "TOHAR", ...(requestKey ? { request_key: requestKey } : {}), ...(incomingLink ? { affiliate_ref: incomingRef, ...(incomingCampaign ? { affiliate_campaign: incomingCampaign } : {}) } : {}),
  }) }));
  return { response, inserted };
}

describe("actual order endpoint duplicate protection", () => {
  it("returns the order already created for the same submission instead of creating another", async () => {
    existingOrder = { order_number: 77, total: 215 }; requestKey = "11111111-1111-4111-8111-111111111111";
    try {
      const { response, inserted } = await submit(null, false);
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ ok: true, order_number: 77, duplicate: true });
      expect(inserted).toHaveLength(0);
    } finally { existingOrder = null; requestKey = undefined; }
  });
  it("creates the order once and stores the submission key when it is new", async () => {
    requestKey = "22222222-2222-4222-8222-222222222222";
    try {
      const { response, inserted } = await submit(null, false);
      expect(response.status).toBe(200);
      expect(inserted).toHaveLength(1);
      expect(inserted[0]).toMatchObject({ request_key: requestKey });
    } finally { requestKey = undefined; }
  });
});

describe("actual order endpoint affiliate attribution", () => {
  it("applies 5% to database-confirmed volumizers and attributes TOHAR", async () => {
    const { response, inserted } = await submit("tohar-owner", false, false, true);
    expect(response.status).toBe(200);
    expect(inserted[0]).toMatchObject({ affiliate_id: "tohar-owner", discount_amount: 10, subtotal: 200, total: 215 });
  });
  it("saves TOHAR's additional 5% and attributes a single order to her", async () => {
    const { response, inserted } = await submit("tohar-owner", true, true);
    expect(response.status).toBe(200);
    expect(inserted).toHaveLength(1);
    expect(inserted[0]).toMatchObject({ affiliate_id: "tohar-owner", discount_code: "TOHAR", discount_amount: 8, subtotal: 160, total: 177 });
  });
  it("saves the coupon owner on an order arriving without a link, even on launch-only items", async () => {
    const { response, inserted } = await submit("tohar-owner", false);
    expect(response.status).toBe(200);
    expect(inserted).toHaveLength(1);
    expect(inserted[0]).toMatchObject({ affiliate_id: "tohar-owner", discount_code: "TOHAR", discount_amount: 0, total: 185 });
  });
  it("saves one attribution to the coupon owner rather than another link", async () => {
    const { response, inserted } = await submit("tohar-owner", true);
    expect(response.status).toBe(200);
    expect(inserted).toHaveLength(1);
    expect(inserted[0]?.["affiliate_id"]).toBe("tohar-owner");
  });
  it("preserves the link owner when the code has no affiliate", async () => {
    const { response, inserted } = await submit(null, true);
    expect(response.status).toBe(200);
    expect(inserted[0]?.["affiliate_id"]).toBe("link-owner");
  });
  it("keeps Tohar's scarf link when her own coupon is used", async () => {
    const { response, inserted } = await submit("tohar-owner", true, true, false, "scarves", "tohar");
    expect(response.status).toBe(200);
    expect(inserted[0]).toMatchObject({ affiliate_id: "tohar-owner", affiliate_campaign: "scarves" });
  });
  it("keeps a volumizer link with no coupon owner override", async () => {
    const { response, inserted } = await submit(null, true, false, true, "volume", "tohar");
    expect(response.status).toBe(200);
    expect(inserted[0]).toMatchObject({ affiliate_id: "tohar-owner", affiliate_campaign: "volume" });
  });
  it("does not give another affiliate's category to the coupon owner", async () => {
    const { response, inserted } = await submit("tohar-owner", true, true, false, "scarves", "other");
    expect(response.status).toBe(200);
    expect(inserted[0]).toMatchObject({ affiliate_id: "tohar-owner", affiliate_campaign: null });
  });
});
