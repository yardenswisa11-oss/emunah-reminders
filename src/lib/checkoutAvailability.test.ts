import { describe, expect, it } from "vitest";
import { canSubmitCheckout, orderEmailVerified } from "./checkoutAvailability";

describe("checkout availability", () => {
  it("accepts shop orders, paid later through the owner's WhatsApp payment link", () => {
    expect(canSubmitCheckout("order")).toBe(true);
  });
  it("keeps gift-card purchases closed", () => {
    expect(canSubmitCheckout("gift_card")).toBe(false);
  });
});

describe("order email verification", () => {
  it("allows an order for the email confirmed by code", () => {
    expect(orderEmailVerified("buyer@example.com", " Buyer@Example.com ")).toBe(true);
  });
  it("blocks an order when no email was confirmed", () => {
    expect(orderEmailVerified("", "buyer@example.com")).toBe(false);
    expect(orderEmailVerified("", "")).toBe(false);
  });
  it("blocks an order when the email was changed after confirming", () => {
    expect(orderEmailVerified("buyer@example.com", "other@example.com")).toBe(false);
  });
});
