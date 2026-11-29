import { describe, expect, it } from "vitest";
import { canSubmitCheckout } from "./checkoutAvailability";

describe("checkout awaiting payment provider", () => {
  it("blocks order and gift-card submission until the payment provider is connected", () => {
    expect(canSubmitCheckout()).toBe(false);
  });
});