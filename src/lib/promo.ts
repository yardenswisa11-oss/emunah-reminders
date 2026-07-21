// Launch promo: 20% off on premium and combined ("משולבות") headscarves.
// IMPORTANT: The prices stored in the admin dashboard are ALREADY the
// discounted (after-20%) prices — i.e. the true amount the customer pays.
// We only display the "before" price with a strikethrough for visual effect.

import type { CartItem } from "@/stores/cartStore";

export const PROMO_PERCENT = 20;
export const PROMO_MULTIPLIER = 1 - PROMO_PERCENT / 100; // 0.8
export const PROMO_LABEL = "מבצע השקה: 20% הנחה על מטפחות פרימיום ומשולבות";
export const PROMO_SHORT = "20% הנחת השקה";

// Product types eligible for the launch promo. Matched by substring so
// variants like "מטפחות פרימיום" / "משולבות" / "משולב" all qualify.
const ELIGIBLE_SUBSTRINGS = ["פרימיום", "משולב"];

export function isPromoEligible(
  _productType?: string[] | string | null | undefined,
): boolean {
  // Launch promo now applies to every product in the shop.
  return true;
}

// Detect items in the "סייל" category — they get an EXTRA 20% off on top
// of the admin-set sale price during the launch promo.
export function isSaleItem(
  productType?: string[] | string | null | undefined,
): boolean {
  if (!productType) return false;
  const arr = Array.isArray(productType) ? productType : [productType];
  return arr.some((t) => typeof t === "string" && t.includes("סייל"));
}

// Effective price to charge / display. For sale items, apply an extra 20%
// discount on top of the admin price. Other items already have the promo
// baked in.
export function getEffectivePrice(
  salePrice: number,
  productType?: string[] | string | null | undefined,
): number {
  if (isSaleItem(productType)) {
    return Math.round(salePrice * PROMO_MULTIPLIER);
  }
  return salePrice;
}

// Round the "before" price to a clean number so it looks natural next to the
// admin-set sale price.
export function getOriginalPrice(salePrice: number): number {
  const raw = salePrice / PROMO_MULTIPLIER;
  return Math.round(raw);
}


export interface PromoResult {
  subtotal: number;
  discount: number;
  total: number;
  pairs: number;
  nextPairNeeded: number;
}

// Kept for backwards compatibility with existing imports. The admin prices
// are already the discounted prices, so there's no additional cart-level
// discount to compute.
export function calcPromo(items: CartItem[]): PromoResult {
  const subtotal = items.reduce(
    (s, it) => s + parseFloat(it.price.amount) * it.quantity,
    0,
  );
  return {
    subtotal,
    discount: 0,
    total: subtotal,
    pairs: 0,
    nextPairNeeded: 0,
  };
}
