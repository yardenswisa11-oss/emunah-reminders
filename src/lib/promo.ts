// Launch promo: LAUNCH_PERCENT off every scarf in the launch categories
// (משולבות, עיצוב מיוחד, פרימיום). Prices entered in the admin dashboard are the
// regular prices; the discounted price is derived from them.
// The rules come from the order server's pricing module so the shop display and
// the charged total can never drift apart.

import type { CartItem } from "@/stores/cartStore";
import {
  computePromotions,
  isBogoCategory,
  CLUB_PERCENT,
  CLUB_STACKS_WITH_LAUNCH,
  LAUNCH_CATEGORIES,
  LAUNCH_PERCENT,
  isLaunchCategory,
  isVolumeCategory,
  launchUnitPrice,
} from "../../supabase/functions/_shared/pricing";

export { CLUB_PERCENT, CLUB_STACKS_WITH_LAUNCH, LAUNCH_CATEGORIES, LAUNCH_PERCENT };

export const PROMO_LABEL = `מבצע השקה — ${LAUNCH_PERCENT}% הנחה על מטפחות משולבות, בעיצוב מיוחד ופרימיום`;
export const PROMO_SHORT = `${LAUNCH_PERCENT}% הנחה לרגל ההשקה`;

export function isSaleItem(
  productType?: string[] | string | null | undefined,
): boolean {
  if (!productType) return false;
  const arr = Array.isArray(productType) ? productType : [productType];
  return arr.some((t) => typeof t === "string" && t.includes("סייל"));
}

export const SALE_PRICE = 60;

// Admin price is the regular price, except sale kerchiefs which are fixed.
export function getEffectivePrice(
  salePrice: number,
  productType?: string[] | string | null | undefined,
): number {
  if (isSaleItem(productType)) return SALE_PRICE;
  return salePrice;
}

export function isLaunchProduct(productType?: string[] | string | null): boolean {
  return !isSaleItem(productType) && isLaunchCategory(productType);
}

/** Price to show/charge: { now, was } — `was` is set only when the launch discount applies. */
export function getDisplayPrice(
  adminPrice: number,
  productType?: string[] | string | null,
): { now: number; was: number | null } {
  const regular = getEffectivePrice(adminPrice, productType);
  if (isLaunchProduct(productType)) return { now: launchUnitPrice(regular), was: regular };
  return { now: regular, was: null };
}

export interface PromoResult {
  subtotal: number;
  discount: number;
  launchDiscount: number;
  bogoDiscount: number;
  bogoFreeQuantity: number;
  launchBase: number;
  total: number;
  /** number of scarves that got the launch discount */
  quantity: number;
  /** amount the club % applies to (items without the launch discount) */
  clubBase: number;
  /** amount discount codes apply to (items without the launch discount) */
  codeBase: number;
  volumeBase: number;
}

export function isSaleCartItem(item: CartItem): boolean {
  const node: any = item.product?.node ?? {};
  return isSaleItem(node.productType) || isSaleItem(node.tags);
}

export function isLaunchCartItem(item: CartItem): boolean {
  const node: any = item.product?.node ?? {};
  return !isSaleCartItem(item) && isLaunchCategory(node.productType);
}

/** Unit price for a cart line: { now, was } like getDisplayPrice. */
export function getCartUnitPrice(item: CartItem, bogoActive = false): { now: number; was: number | null } {
  const regular = parseFloat(item.price.amount);
  if (isLaunchCartItem(item) && !(bogoActive && isBogoCategory(item.product.node.productType))) return { now: launchUnitPrice(regular), was: regular };
  return { now: regular, was: null };
}

export function calcPromo(items: CartItem[]): PromoResult {
  const promo = computePromotions(items.map((item) => ({
    unitPrice: parseFloat(item.price.amount), quantity: item.quantity,
    isSale: isSaleCartItem(item), isLaunch: isLaunchCartItem(item),
    isVolume: isVolumeCategory(item.product.node.productType),
    isBogo: isBogoCategory(item.product.node.productType),
  })));
  return {
    subtotal: promo.subtotal,
    discount: promo.promoDiscount + promo.bogoDiscount,
    launchDiscount: promo.promoDiscount,
    bogoDiscount: promo.bogoDiscount,
    bogoFreeQuantity: promo.bogoFreeQuantity,
    launchBase: promo.launchBase,
    total: promo.promoSubtotal,
    quantity: promo.quantity,
    clubBase: CLUB_STACKS_WITH_LAUNCH ? promo.nonLaunchBase + promo.launchBase : promo.nonLaunchBase,
    codeBase: promo.nonLaunchBase,
    volumeBase: promo.volumeBase,
  };
}
