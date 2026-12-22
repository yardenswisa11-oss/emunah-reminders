import { describe, expect, it } from "vitest";
import { acceptsAffiliateCoupon, resolveOrderAffiliate } from "../../supabase/functions/_shared/affiliateCoupon";
import { computeOrderTotals } from "../../supabase/functions/_shared/pricing";

describe("influencer coupon attribution", () => {
  it("attributes a coupon purchase without an incoming link", () => {
    expect(resolveOrderAffiliate("tohar", null)).toBe("tohar");
  });
  it("credits only the coupon owner when a different influencer link was used", () => {
    expect(resolveOrderAffiliate("tohar", "other")).toBe("tohar");
  });
  it("preserves link attribution when no active coupon owner exists", () => {
    expect(resolveOrderAffiliate(null, "other")).toBe("other");
    expect(resolveOrderAffiliate(null, null)).toBeNull();
  });
  it("accepts an influencer code on launch-only items without stacking discounts", () => {
    expect(acceptsAffiliateCoupon(0, "tohar")).toBe(true);
    const totals = computeOrderTotals({
      lines: [{ unitPrice: 200, quantity: 1, isSale: false, isLaunch: true }],
      isClubMember: false, discountCode: { percent_off: 10, amount_off: null, min_order_amount: 0 },
      giftCardBalance: 0, shipping: { flat_rate: 25, free_shipping_threshold: null },
    });
    expect(totals.promoDiscount).toBe(40);
    expect(totals.codeDiscount).toBe(0);
    expect(totals.total).toBe(185);
  });
  it("continues to reject ordinary discount codes on launch-only items", () => {
    expect(acceptsAffiliateCoupon(0, null)).toBe(false);
    expect(acceptsAffiliateCoupon(100, null)).toBe(true);
  });
});