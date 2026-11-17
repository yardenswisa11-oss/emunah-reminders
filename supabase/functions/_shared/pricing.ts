// Pure order-pricing rules shared by the order server and its tests.
// Keep free of Deno / npm imports so it can be unit-tested with vitest.

export const SALE_PRICE = 60;
export const CLUB_PERCENT = 10;

export function getTierDiscount(qty: number): number {
  if (qty >= 4) return 105;
  if (qty === 3) return 70;
  if (qty === 2) return 35;
  return 0;
}

export function isSaleTagged(values?: string[] | null): boolean {
  return (values ?? []).some((t) => typeof t === "string" && t.includes("סייל"));
}

export interface PricedLine {
  unitPrice: number;
  quantity: number;
  isSale: boolean;
}

export interface DiscountCodeRule {
  percent_off: number | null;
  amount_off: number | null;
  min_order_amount: number | null;
}

export interface ShippingRule {
  flat_rate: number;
  free_shipping_threshold: number | null;
}

export interface OrderTotals {
  subtotal: number;
  promoDiscount: number;
  clubDiscount: number;
  codeDiscount: number;
  /** subtotal after the tiered promo (stored as orders.subtotal) */
  promoSubtotal: number;
  shipping: number;
  giftAmount: number;
  total: number;
  quantity: number;
  /** false when a discount code was given but the order is below its minimum */
  codeApplies: boolean;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function computeOrderTotals(input: {
  lines: PricedLine[];
  isClubMember: boolean;
  discountCode: DiscountCodeRule | null;
  giftCardBalance: number;
  shipping: ShippingRule;
}): OrderTotals {
  const { lines, isClubMember, discountCode, giftCardBalance, shipping } = input;
  const subtotal = round2(lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0));
  const eligible = lines.filter((l) => !l.isSale);
  const quantity = eligible.reduce((s, l) => s + l.quantity, 0);
  const eligibleSubtotal = eligible.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const promoCandidate = Math.min(getTierDiscount(quantity), eligibleSubtotal);

  // No stacking: whichever is better — club 10% or the tiered promo.
  const clubCandidate = isClubMember ? round2(subtotal * (CLUB_PERCENT / 100)) : 0;
  const useClub = clubCandidate > promoCandidate;
  const clubDiscount = useClub ? clubCandidate : 0;
  const promoDiscount = useClub ? 0 : promoCandidate;
  const promoSubtotal = Math.max(0, round2(subtotal - promoDiscount));

  let codeDiscount = 0;
  let codeApplies = true;
  if (discountCode) {
    if (discountCode.min_order_amount && promoSubtotal < Number(discountCode.min_order_amount)) {
      codeApplies = false;
    } else {
      if (discountCode.percent_off) {
        codeDiscount = round2(promoSubtotal * (discountCode.percent_off / 100));
      }
      if (discountCode.amount_off) {
        codeDiscount = Math.max(codeDiscount, Number(discountCode.amount_off));
      }
      codeDiscount = Math.min(codeDiscount, promoSubtotal);
    }
  }

  const subtotalAfterDiscount = Math.max(0, round2(promoSubtotal - clubDiscount - codeDiscount));
  const giftCandidate = Math.min(Math.max(0, giftCardBalance), promoSubtotal);
  const netAfterAll = Math.max(0, subtotalAfterDiscount - giftCandidate);
  const freeShip =
    shipping.free_shipping_threshold != null &&
    shipping.free_shipping_threshold > 0 &&
    netAfterAll >= shipping.free_shipping_threshold;
  const shippingPrice = freeShip ? 0 : shipping.flat_rate;
  const totalBeforeGift = round2(subtotalAfterDiscount + shippingPrice);
  const giftAmount = round2(Math.min(giftCandidate, totalBeforeGift));
  const total = Math.max(0, round2(totalBeforeGift - giftAmount));

  return {
    subtotal,
    promoDiscount,
    clubDiscount,
    codeDiscount,
    promoSubtotal,
    shipping: shippingPrice,
    giftAmount,
    total,
    quantity,
    codeApplies,
  };
}
