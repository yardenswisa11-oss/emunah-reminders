import { describe, it, expect } from "vitest";
import { computeOrderTotals, isLaunchCategory, isVolumeCategory, launchUnitPrice, couponSubtotal, type PricedLine } from "../../supabase/functions/_shared/pricing";
import { mayReceiveFirstClubDiscount } from "./clubDiscount";

const ship = { flat_rate: 35, free_shipping_threshold: 450 };
const base = { isClubMember: false, discountCode: null, giftCardBalance: 0, shipping: ship };
// launch-category scarves (משולבות / עיצוב מיוחד / פרימיום)
const scarves = (n: number, price = 150): PricedLine[] => [{ unitPrice: price, quantity: n, isSale: false, isLaunch: true }];
// scarves outside the launch categories (e.g. נפחים)
const other = (n: number, price = 150): PricedLine[] => [{ unitPrice: price, quantity: n, isSale: false, isLaunch: false }];

describe("server order pricing", () => {
  it("TOHAR discounts all volumizers by 5% while retaining evening discounts", () => {
    const discountCode = { percent_off: 5, amount_off: null, min_order_amount: 0, discount_scope: "launch_and_volume" };
    const volume = { unitPrice: 100, quantity: 1, isSale: false, isLaunch: false, isVolume: true };
    expect(isVolumeCategory(["נפחים"])).toBe(true);
    expect(isVolumeCategory(["סייל"])).toBe(false);
    expect(computeOrderTotals({ ...base, lines: [volume], discountCode }).codeDiscount).toBe(5);
    expect(computeOrderTotals({ ...base, lines: [volume, ...scarves(1, 200), ...other(1, 100), { unitPrice: 60, quantity: 1, isSale: true, isLaunch: false }], discountCode }).codeDiscount).toBe(13);
    expect(computeOrderTotals({ ...base, lines: [{ ...volume, quantity: 3 }], discountCode }).codeDiscount).toBe(15);
    expect(couponSubtotal(260, 160, "launch_and_volume", 100)).toBe(260);
  });
  it("club member with a coupon: no double discount, the larger saving stays", () => {
    const welcome = { percent_off: 15, amount_off: null, min_order_amount: 0 };
    const bigger = computeOrderTotals({ ...base, isClubMember: true, lines: other(1, 100), discountCode: welcome });
    expect([bigger.clubDiscount, bigger.codeDiscount]).toEqual([0, 15]);
    const tohar = { percent_off: 5, amount_off: null, min_order_amount: 0, discount_scope: "launch_and_volume" };
    const volume = { unitPrice: 100, quantity: 1, isSale: false, isLaunch: false, isVolume: true };
    // volumizer: club 10% beats TOHAR 5%; the evening scarf keeps TOHAR's extra 5% (other item, no stacking)
    const mixed = computeOrderTotals({ ...base, isClubMember: true, lines: [volume, ...scarves(1, 200)], discountCode: tohar });
    expect([mixed.clubDiscount, mixed.codeDiscount]).toEqual([10, 8]);
    const noMember = computeOrderTotals({ ...base, lines: [volume], discountCode: tohar });
    expect([noMember.clubDiscount, noMember.codeDiscount]).toEqual([0, 5]);
  });
  it("TOHAR gives 5% after the 20% evening discount, not 25% of the original price", () => {
    const totals = computeOrderTotals({ ...base, lines: scarves(1, 200), discountCode: { percent_off: 5, amount_off: null, min_order_amount: 0, discount_scope: "launch_only" } });
    expect(totals.promoSubtotal).toBe(160);
    expect(totals.codeDiscount).toBe(8);
    expect(totals.total).toBe(187);
    expect(couponSubtotal(0, 160, "launch_only")).toBe(160);
  });
  it("TOHAR excludes non-launch and sale items and follows quantity changes", () => {
    const code = { percent_off: 5, amount_off: null, min_order_amount: 0, discount_scope: "launch_only" };
    const lines = [...scarves(2, 200), ...other(1, 100), { unitPrice: 60, quantity: 1, isSale: true, isLaunch: true }];
    expect(computeOrderTotals({ ...base, lines, discountCode: code }).codeDiscount).toBe(16);
    expect(computeOrderTotals({ ...base, lines: other(1, 100), discountCode: code }).codeDiscount).toBe(0);
    expect(computeOrderTotals({ ...base, lines: scarves(1, 200), discountCode: code }).codeDiscount).toBe(8);
  });
  it("gives exactly 10% on a member's first purchase without a coupon", () => {
    const totals = computeOrderTotals({ ...base, lines: other(1, 100), isClubMember: mayReceiveFirstClubDiscount(true, false) });
    expect(totals.clubDiscount).toBe(10);
    expect(totals.total).toBe(125);
  });

  it("gives no club discount on a member's second purchase", () => {
    const totals = computeOrderTotals({ ...base, lines: other(1, 100), isClubMember: mayReceiveFirstClubDiscount(true, true) });
    expect(totals.clubDiscount).toBe(0);
    expect(totals.total).toBe(135);
  });
  it("launch scarf gets 20% off, plus ₪35 shipping", () => {
    const t = computeOrderTotals({ ...base, lines: scarves(1, 150) });
    expect(t.promoDiscount).toBe(30);
    expect(t.shipping).toBe(35);
    expect(t.total).toBe(155);
  });

  it("20% launch price is rounded-sm to a whole shekel", () => {
    expect(launchUnitPrice(189)).toBe(151);
    expect(computeOrderTotals({ ...base, lines: scarves(2, 189) }).promoDiscount).toBe(76);
  });

  it("only משולבות, עיצוב מיוחד and פרימיום are in the launch promo", () => {
    expect(isLaunchCategory(["מטפחות משולבות"])).toBe(true);
    expect(isLaunchCategory(["מטפחות בעיצוב מיוחד"])).toBe(true);
    expect(isLaunchCategory(["מטפחות פרימיום"])).toBe(true);
    expect(isLaunchCategory(["נפחים"])).toBe(false);
    expect(computeOrderTotals({ ...base, lines: other(2) }).promoDiscount).toBe(0);
  });

  it("sale scarves never get the launch discount", () => {
    const t = computeOrderTotals({
      ...base,
      lines: [{ unitPrice: 60, quantity: 3, isSale: true, isLaunch: true }],
    });
    expect(t.promoDiscount).toBe(0);
  });

  it("no stacking: club 10% only on items without the launch discount", () => {
    const launchOnly = computeOrderTotals({ ...base, isClubMember: true, lines: scarves(1, 200) });
    expect(launchOnly.promoDiscount).toBe(40);
    expect(launchOnly.clubDiscount).toBe(0);
    const mixed = computeOrderTotals({ ...base, isClubMember: true, lines: [...scarves(1, 200), ...other(1, 100)] });
    expect(mixed.promoDiscount).toBe(40);
    expect(mixed.clubDiscount).toBe(10);
  });

  it("WELCOME10 code applies only to items outside the launch promo", () => {
    const code = { percent_off: 10, amount_off: null, min_order_amount: 0 };
    const launchOnly = computeOrderTotals({ ...base, discountCode: code, lines: scarves(1, 200) });
    expect(launchOnly.codeDiscount).toBe(0);
    const mixed = computeOrderTotals({ ...base, discountCode: code, lines: [...scarves(1, 200), ...other(1, 100)] });
    expect(mixed.codeDiscount).toBe(10);
  });

  it("free shipping from ₪450 after discounts", () => {
    const t = computeOrderTotals({ ...base, lines: scarves(4, 150) }); // 600 - 120 = 480
    expect(t.shipping).toBe(0);
    expect(t.total).toBe(480);
    const below = computeOrderTotals({ ...base, lines: scarves(3, 180) }); // 540 - 108 = 432
    expect(below.shipping).toBe(35);
  });

  it("gift card covers at most its balance", () => {
    const t = computeOrderTotals({ ...base, giftCardBalance: 100, lines: other(1) });
    expect(t.giftAmount).toBe(100);
    expect(t.total).toBe(85);
  });

  it("discount code below its minimum order does not apply", () => {
    const t = computeOrderTotals({
      ...base,
      discountCode: { percent_off: 10, amount_off: null, min_order_amount: 300 },
      lines: other(1),
    });
    expect(t.codeApplies).toBe(false);
    expect(t.codeDiscount).toBe(0);
  });
});
