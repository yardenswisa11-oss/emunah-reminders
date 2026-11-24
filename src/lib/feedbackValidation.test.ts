import { describe, expect, it } from "vitest";
import { feedbackSchema } from "./feedbackValidation";
import { isValidInquiryPhone } from "../../supabase/functions/_shared/inquiryValidation";

describe("inquiry contact details", () => {
  it("retains the entered name rather than relying on a signed-in profile", () => {
    const result = feedbackSchema.parse({ name: "  ירדן סויסה  ", message: "פנייה לבדיקה", phone: "", email: "" });
    expect(result.name).toBe("ירדן סויסה");
  });
  it("rejects invalid phone numbers in both shared server validation and the form", () => {
    for (const phone of ["abc", "123", "050123456", "05012345678", "050abc1234567", "+1 0501234567"]) {
      expect(isValidInquiryPhone(phone)).toBe(false);
      expect(feedbackSchema.safeParse({ message: "פנייה לבדיקה", phone }).success).toBe(false);
    }
  });
  it("accepts Israeli mobile, landline and country-code formats", () => {
    for (const phone of ["050-1234567", "02-1234567", "0771234567", "+972 50 1234567", "00972 50 1234567"]) {
      expect(isValidInquiryPhone(phone)).toBe(true);
      expect(feedbackSchema.safeParse({ message: "פנייה לבדיקה", phone }).success).toBe(true);
    }
  });
  it("preserves optional contact fields", () => {
    expect(feedbackSchema.safeParse({ message: "פנייה לבדיקה", name: "", phone: "", email: "" }).success).toBe(true);
  });
});