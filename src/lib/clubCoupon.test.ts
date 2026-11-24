import { describe, expect, it } from "vitest";
import { mayUseClubCoupon } from "../../supabase/functions/_shared/clubCoupon";

describe("personal club coupons", () => {
  it("works without login when checkout email is the owner's", () => {
    expect(mayUseClubCoupon("CLUB-ONE", "one@example.com", true, " One@example.com")).toBe(true);
  });
  it("is rejected with someone else's checkout email", () => {
    expect(mayUseClubCoupon("CLUB-ONE", "one@example.com", true, "two@example.com")).toBe(false);
    expect(mayUseClubCoupon("CLUB-ONE", "one@example.com", true, null)).toBe(false);
  });
  it("is rejected when the owner left the club", () => {
    expect(mayUseClubCoupon("CLUB-ONE", "one@example.com", false, "one@example.com")).toBe(false);
  });
  it("retires the shared WELCOME10 code", () => {
    expect(mayUseClubCoupon("WELCOME10", null, true, "one@example.com")).toBe(false);
  });
});
