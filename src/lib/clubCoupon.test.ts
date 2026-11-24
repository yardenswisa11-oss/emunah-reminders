import { describe, expect, it } from "vitest";
import { mayUseClubCoupon } from "../../supabase/functions/_shared/clubCoupon";

describe("personal club coupons", () => {
  it("allows only the verified member owning the coupon", () => {
    expect(mayUseClubCoupon("CLUB-ONE", "one@example.com", "one@example.com", true, "one@example.com")).toBe(true);
    expect(mayUseClubCoupon("CLUB-ONE", "one@example.com", "two@example.com", true, "one@example.com")).toBe(false);
    expect(mayUseClubCoupon("CLUB-ONE", "one@example.com", null, false, "one@example.com")).toBe(false);
    expect(mayUseClubCoupon("CLUB-ONE", "one@example.com", "one@example.com", false)).toBe(false);
  });
  it("does not allow a personal coupon with someone else's checkout email", () => {
    expect(mayUseClubCoupon("CLUB-ONE", "one@example.com", "one@example.com", true, "two@example.com")).toBe(false);
  });
  it("retires the shared WELCOME10 code", () => {
    expect(mayUseClubCoupon("WELCOME10", null, "one@example.com", true)).toBe(false);
  });
});