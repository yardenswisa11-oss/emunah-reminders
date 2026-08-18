// Launch promo (tiered): the more scarves in the cart, the bigger the discount.
// Prices entered in the admin dashboard are the regular base prices — no
// additional percentage discount is ever applied to them.

import type { CartItem } from "@/stores/cartStore";

export const PROMO_LABEL = "מבצע השקה — ככל שקונים יותר, חוסכים יותר";
export const PROMO_SHORT = "הנחה מ־2 מטפחות";

export const PROMO_TIERS = [
  { qty: 2, discount: 35 },
  { qty: 3, discount: 70 },
  { qty: 4, discount: 105 },
];

export function getTierDiscount(qty: number): number {
  if (qty >= 4) return 105;
  if (qty === 3) return 70;
  if (qty === 2) return 35;
  return 0;
}

// Message encouraging the customer to add one more scarf.
export function getPromoNudge(qty: number): string | null {
  if (qty === 1) return "👑 הוסיפי עוד מטפחת ותקבלי 35 ₪ הנחה!";
  if (qty === 2) return "🔥 הוסיפי עוד מטפחת והחיסכון שלך יקפוץ ל־70 ₪!";
  if (qty === 3) return "✨ הוסיפי עוד מטפחת אחת והחיסכון יקפוץ ל־105 ₪!";
  if (qty >= 4) return "🎉 מעולה! קיבלת 105 ₪ הנחה במסגרת מבצע ההשקה";
  return null;
}

export function isSaleItem(
  productType?: string[] | string | null | undefined,
): boolean {
  if (!productType) return false;
  const arr = Array.isArray(productType) ? productType : [productType];
  return arr.some((t) => typeof t === "string" && t.includes("סייל"));
}

export const SALE_PRICE = 60;

// Admin price is the final base price, except sale kerchiefs which are fixed.
export function getEffectivePrice(
  salePrice: number,
  productType?: string[] | string | null | undefined,
): number {
  if (isSaleItem(productType)) return SALE_PRICE;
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

export function isSaleCartItem(item: CartItem): boolean {
  const node: any = item.product?.node ?? {};
  return isSaleItem(node.productType) || isSaleItem(node.tags);
}

export function calcPromo(items: CartItem[]): PromoResult {
  const subtotal = items.reduce(
    (s, it) => s + parseFloat(it.price.amount) * it.quantity,
    0,
  );
  // Sale scarves (₪60) are excluded from the tiered launch promo.
  const eligible = items.filter((it) => !isSaleCartItem(it));
  const quantity = eligible.reduce((s, it) => s + it.quantity, 0);
  const eligibleSubtotal = eligible.reduce(
    (s, it) => s + parseFloat(it.price.amount) * it.quantity,
    0,
  );
  const discount = Math.min(getTierDiscount(quantity), eligibleSubtotal);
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
