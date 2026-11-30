import { describe, it, expect } from "vitest";
import { countGivingOrders, givingRaised, GIVING_PER_ORDER } from "./giving";

describe("giving project", () => {
  it("sets aside 10 ₪ per purchase, not per item", () => {
    expect(GIVING_PER_ORDER).toBe(10);
    expect(givingRaised(3)).toBe(30);
    const oneOrderManyItems = [{ payment_status: "paid", fulfillment_status: "unfulfilled", items: [{ quantity: 4 }] }];
    expect(givingRaised(countGivingOrders(oneOrderManyItems))).toBe(10);
  });

  it("counts only paid orders, never pending, failed, refunded or cancelled", () => {
    const orders = [
      { payment_status: "paid", fulfillment_status: "shipped" },
      { payment_status: "pending", fulfillment_status: "unfulfilled" },
      { payment_status: "failed", fulfillment_status: "unfulfilled" },
      { payment_status: "refunded", fulfillment_status: "delivered" },
      { payment_status: "paid", fulfillment_status: "cancelled" },
    ];
    expect(countGivingOrders(orders)).toBe(1);
  });
});
