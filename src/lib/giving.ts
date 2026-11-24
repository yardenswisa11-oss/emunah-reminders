/**
 * "הכתר שלך – השמחה שלה" — the shop's ongoing giving project.
 * For every item bought (scarves and volumizers alike), the business sets aside
 * a fixed sum (on its own account — the customer pays nothing extra) to fund
 * festive scarves for brides. The same rule is counted in the database by
 * `giving_stats()` (admin only): only orders marked paid and not cancelled.
 */
export const GIVING_NAME = "הכתר שלך – השמחה שלה";
export const GIVING_PER_SCARF = 10;
export const GIVING_PATH = "/giving";

/** Volumizers count too, but their product page wording says "פריט" instead of "מטפחת". */
export function isScarf(productType?: string[] | string | null): boolean {
  const arr = !productType ? [] : Array.isArray(productType) ? productType : [productType];
  return !arr.some((t) => t.trim() === "נפחים");
}

/** Product-page line for the giving project. */
export function givingLine(productType?: string[] | string | null): string {
  return isScarf(productType)
    ? `🤍 מכל מטפחת שנרכשת, ${GIVING_PER_SCARF} ₪ מוקדשים לשמח עוד כלה`
    : `🤍 מכל פריט שנרכש, ${GIVING_PER_SCARF} ₪ מוקדשים לשמח עוד כלה`;
}

type OrderLike = {
  payment_status: string;
  fulfillment_status: string;
  items: { quantity: number }[];
};

/** Items that count toward the project: paid orders only, cancellations/refunds excluded. */
export function countGivingItems(orders: OrderLike[]): number {
  return orders
    .filter((o) => o.payment_status === "paid" && o.fulfillment_status !== "cancelled")
    .flatMap((o) => o.items)
    .reduce((n, i) => n + i.quantity, 0);
}

export const givingRaised = (items: number) => items * GIVING_PER_SCARF;
