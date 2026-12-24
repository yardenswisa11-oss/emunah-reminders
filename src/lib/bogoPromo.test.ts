import { describe, expect, it } from "vitest";
import { calcPromo } from "./promo";
import type { CartItem } from "@/stores/cartStore";
import { isBogoCategory } from "../../supabase/functions/_shared/pricing";

const item = (type: string, price: number, quantity = 1): CartItem => ({
  lineId: null, variantId: type, variantTitle: "צבע", quantity, selectedOptions: [],
  price: { amount: String(price), currencyCode: "ILS" },
  product: { node: { id: type, handle: type, title: type, description: "", productType: [type], options: [],
    images: { edges: [] }, variants: { edges: [] }, priceRange: { minVariantPrice: { amount: String(price), currencyCode: "ILS" } },
  } },
});
describe("2+1 cart and checkout preview", () => {
  it("recognises everyday, long and square scarves", () => {
    expect(isBogoCategory(["מטפחות יומיומיות"])).toBe(true);
    expect(isBogoCategory(["מטפחות מרובעות"])).toBe(true);
    expect(isBogoCategory(["לונגים"])).toBe(true);
    expect(isBogoCategory(["מטפחות פרימיום"])).toBe(false);
  });
  it("keeps long scarves in the mixed everyday 2+1 offer", () => {
    const promo = calcPromo([item("לונגים", 60, 2), item("מטפחות מרובעות", 80)]);
    expect([promo.bogoDiscount, promo.total]).toEqual([60, 140]);
  });
  it("matches the server discount for mixed categories and excludes the group from coupons", () => {
    const promo = calcPromo([item("מטפחות יומיומיות", 60, 2), item("מטפחות מרובעות", 80), item("מטפחות פרימיום", 200)]);
    expect([promo.subtotal, promo.bogoDiscount, promo.launchDiscount, promo.total]).toEqual([400, 60, 40, 300]);
    expect([promo.clubBase, promo.codeBase, promo.launchBase]).toEqual([0, 0, 160]);
  });
  it("updates when a quantity drops below three", () => {
    expect(calcPromo([item("מטפחות יומיומיות", 60, 3)]).total).toBe(120);
    const promo = calcPromo([item("מטפחות יומיומיות", 60, 2)]);
    expect([promo.bogoDiscount, promo.clubBase, promo.total]).toEqual([0, 120, 120]);
  });
});
