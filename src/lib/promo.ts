// Launch promo (tiered): the more scarves in the cart, the bigger the discount.
// Prices entered in the admin dashboard are the regular base prices — no
// additional percentage discount is ever applied to them.

import type { CartItem } from "@/stores/cartStore";

export const PROMO_LABEL = "מבצע השקה — ככל שקונים יותר, חוסכים יותר";
export const PROMO_SHORT = "עד ₪100 הנחה";

export const PROMO_TIERS = [
  { qty: 1, discount: 25 },
  { qty: 2, discount: 50 },
  { qty: 3, discount: 100 },
];

export function getTierDiscount(qty: number): number {
  if (qty >= 3) return 100;
  if (qty === 2) return 50;
  if (qty === 1) return 25;
  return 0;
}

// Message encouraging the customer to add one more scarf.
export function getPromoNudge(qty: number): string | null {
  if (qty === 1) return "👑 הוסיפי עוד מטפחת והחיסכון שלך יגדל ל־50 ₪!";
  if (qty === 2) return "🔥 הוסיפי עוד מטפחת אחת והחיסכון שלך יקפוץ ל־100 ₪!";
  if (qty >= 3) return "🎉 מעולה! קיבלת 100 ₪ הנחה במסגרת מבצע ההשקה";
  return null;
}

export function isSaleItem(
  productType?: string[] | string | null | undefined,
): boolean {
  if (!productType) return false;
  const arr = Array.isArray(productType) ? productType : [productType];
  return arr.some((t) => typeof t === "string" && t.includes("סייל"));
}

// Admin price is the final base price.
export function getEffectivePrice(
  salePrice: number,
  _productType?: string[] | string | null | undefined,
): number {
  return salePrice;
}

export interface PromoResult {
  subtotal: number;
  discount: number;
  total: number;
  quantity: number;
  nudge: string | null;
  /** @deprecated kept for backwards compatibility */
  pairs: number;
  nextPairNeeded: number;
}

export function calcPromo(items: CartItem[]): PromoResult {
  const subtotal = items.reduce(
    (s, it) => s + parseFloat(it.price.amount) * it.quantity,
    0,
  );
  const quantity = items.reduce((s, it) => s + it.quantity, 0);
  const discount = Math.min(getTierDiscount(quantity), subtotal);
  return {
    subtotal,
    discount,
    total: Math.max(0, subtotal - discount),
    quantity,
    nudge: getPromoNudge(quantity),
    pairs: 0,
    nextPairNeeded: 0,
  };
}
