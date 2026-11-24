import { describe, it, expect } from "vitest";
import { countGivingItems, givingRaised, GIVING_PER_SCARF } from "./giving";

describe("giving project", () => {
  it("sets aside 10 ₪ per item", () => {
    expect(GIVING_PER_SCARF).toBe(10);
    expect(givingRaised(3)).toBe(30);
  });

  it("counts only paid orders, never pending, failed, refunded or cancelled", () => {
    const items = [{ quantity: 2 }];
    const orders = [
      { payment_status: "paid", fulfillment_status: "shipped", items },
      { payment_status: "pending", fulfillment_status: "unfulfilled", items },
      { payment_status: "failed", fulfillment_status: "unfulfilled", items },
      { payment_status: "refunded", fulfillment_status: "delivered", items },
      { payment_status: "paid", fulfillment_status: "cancelled", items },
    ];
    expect(countGivingItems(orders)).toBe(2);
  });

  it("counts volumizers as well as scarves in a paid order", () => {
    const orders = [
      { payment_status: "paid", fulfillment_status: "unfulfilled", items: [{ quantity: 1 }, { quantity: 3 }] },
    ];
    expect(countGivingItems(orders)).toBe(4);
  });
});
