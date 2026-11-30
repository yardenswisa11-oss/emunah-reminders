/**
 * "הכתר שלך – השמחה שלה" — the shop's ongoing giving project.
 * For every purchase (one order, whatever it contains), the business sets aside
 * a fixed sum (on its own account — the customer pays nothing extra) to fund
 * festive scarves for brides. The same rule is counted in the database by
 * `giving_stats()` (admin only): only orders marked paid and not cancelled.
 */
export const GIVING_NAME = "הכתר שלך – השמחה שלה";
/** Set aside once per paid order — not per item. */
export const GIVING_PER_ORDER = 10;
export const GIVING_PATH = "/giving";

/** Product-page line for the giving project. */
export function givingLine(): string {
  return `🤍 מכל קנייה באתר, ${GIVING_PER_ORDER} ₪ מוקדשים לשמח עוד כלה`;
}

type OrderLike = {
  payment_status: string;
  fulfillment_status: string;
};

/** Orders that count toward the project: paid only, cancellations/refunds excluded. */
export function countGivingOrders(orders: OrderLike[]): number {
  return orders.filter((o) => o.payment_status === "paid" && o.fulfillment_status !== "cancelled").length;
}

export const givingRaised = (orders: number) => orders * GIVING_PER_ORDER;
