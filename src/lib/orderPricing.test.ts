import { describe, it, expect } from "vitest";
import { computeOrderTotals, type PricedLine } from "../../supabase/functions/_shared/pricing";

const ship = { flat_rate: 35, free_shipping_threshold: 450 };
const base = { isClubMember: false, discountCode: null, giftCardBalance: 0, shipping: ship };
const scarves = (n: number, price = 150): PricedLine[] => [{ unitPrice: price, quantity: n, isSale: false }];

describe("server order pricing", () => {
  it("one scarf pays full price plus ₪35 shipping", () => {
    const t = computeOrderTotals({ ...base, lines: scarves(1) });
    expect(t.total).toBe(185);
    expect(t.shipping).toBe(35);
  });

  it("tiered promo: 2 = ₪35, 3 = ₪70, 4+ = ₪105 off", () => {
    expect(computeOrderTotals({ ...base, lines: scarves(2) }).promoDiscount).toBe(35);
    expect(computeOrderTotals({ ...base, lines: scarves(3) }).promoDiscount).toBe(70);
    expect(computeOrderTotals({ ...base, lines: scarves(5) }).promoDiscount).toBe(105);
  });

  it("sale scarves are excluded from the tiered promo", () => {
    const t = computeOrderTotals({
      ...base,
      lines: [{ unitPrice: 60, quantity: 3, isSale: true }, { unitPrice: 150, quantity: 1, isSale: false }],
    });
    expect(t.promoDiscount).toBe(0);
  });

  it("club 10% replaces the promo only when it is bigger (no stacking)", () => {
    const small = computeOrderTotals({ ...base, isClubMember: true, lines: scarves(1, 200) });
    expect(small.clubDiscount).toBe(20);
    expect(small.promoDiscount).toBe(0);
    const tiered = computeOrderTotals({ ...base, isClubMember: true, lines: scarves(2, 150) });
    expect(tiered.promoDiscount).toBe(35);
    expect(tiered.clubDiscount).toBe(0);
  });

  it("free shipping from ₪450 after discounts", () => {
    const t = computeOrderTotals({ ...base, lines: scarves(4, 140) }); // 560 - 105 = 455
    expect(t.shipping).toBe(0);
    expect(t.total).toBe(455);
  });

  it("gift card covers at most its balance", () => {
    const t = computeOrderTotals({ ...base, giftCardBalance: 100, lines: scarves(1) });
    expect(t.giftAmount).toBe(100);
    expect(t.total).toBe(85);
  });

  it("discount code below its minimum order does not apply", () => {
    const t = computeOrderTotals({
      ...base,
      discountCode: { percent_off: 10, amount_off: null, min_order_amount: 300 },
      lines: scarves(1),
    });
    expect(t.codeApplies).toBe(false);
    expect(t.codeDiscount).toBe(0);
  });
});
