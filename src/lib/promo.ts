// Launch promo: every 2 scarves = ₪250
// Applies across ALL items in the cart. We pair the most expensive units
// first so the customer gets the maximum saving.

import type { CartItem } from "@/stores/cartStore";

export const PROMO_PAIR_PRICE = 250;
export const PROMO_LABEL = "מבצע השקה: 2 מטפחות ב-₪250";
export const PROMO_SHORT = "2 ב-₪250";

export interface PromoResult {
  subtotal: number;       // original sum
  discount: number;       // amount saved
  total: number;          // after promo
  pairs: number;          // number of qualifying pairs
  nextPairNeeded: number; // items left to complete next pair (0 or 1)
}

export function calcPromo(items: CartItem[]): PromoResult {
  // Flatten each unit into its own price entry
  const units: number[] = [];
  for (const it of items) {
    const p = parseFloat(it.price.amount);
    for (let i = 0; i < it.quantity; i++) units.push(p);
  }
  const subtotal = units.reduce((s, p) => s + p, 0);
  // Sort descending – pair the most expensive units → max savings
  units.sort((a, b) => b - a);

  const pairs = Math.floor(units.length / 2);
  let pairedOriginal = 0;
  for (let i = 0; i < pairs * 2; i++) pairedOriginal += units[i];

  // Discount only applies when the pair price is lower than original
  const pairedPromo = pairs * PROMO_PAIR_PRICE;
  const discount = Math.max(0, pairedOriginal - pairedPromo);
  const total = subtotal - discount;
  const nextPairNeeded = units.length % 2 === 0 ? 0 : 1;

  return { subtotal, discount, total, pairs, nextPairNeeded };
}
