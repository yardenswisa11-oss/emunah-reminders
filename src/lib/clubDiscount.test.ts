import { describe, expect, it } from "vitest";
import { clubDiscountEmailSchema, mayReceiveFirstClubDiscount } from "./clubDiscount";

describe("email-only first-purchase club discount", () => {
  it("recognizes a normalized email without any link or code", () => {
    expect(clubDiscountEmailSchema.parse("  Member@Example.com  ")).toBe("member@example.com");
    expect(clubDiscountEmailSchema.safeParse("not-an-email").success).toBe(false);
  });
  it("allows an active member's first purchase", () => {
    expect(mayReceiveFirstClubDiscount(true, false)).toBe(true);
  });
  it("refuses another purchase, including an existing pending order", () => {
    expect(mayReceiveFirstClubDiscount(true, true)).toBe(false);
  });
  it("does not grant a discount to a non-member", () => {
    expect(mayReceiveFirstClubDiscount(false, false)).toBe(false);
  });
});