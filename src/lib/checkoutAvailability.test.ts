import { describe, expect, it } from "vitest";
import { canSubmitCheckout } from "./checkoutAvailability";

describe("checkout availability", () => {
  it("accepts shop orders, paid later through the owner's WhatsApp payment link", () => {
    expect(canSubmitCheckout("order")).toBe(true);
  });
  it("keeps gift-card purchases closed", () => {
    expect(canSubmitCheckout("gift_card")).toBe(false);
  });
});
