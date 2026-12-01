import { describe, expect, it } from "vitest";
import { customerToOwnerLink, ownerToCustomerLink, toWhatsappNumber } from "../../supabase/functions/_shared/whatsappLinks";

const order = { orderNumber: "1042", customerName: "שרה", customerPhone: "052-1234567", total: 264, address: "הרצל 1, בני ברק",
  items: [{ title: "מטפחת פרימיום", variantTitle: "שחור", quantity: 2 }] };

describe("manual payment WhatsApp links", () => {
  it("turns an Israeli mobile into an international WhatsApp number", () => {
    expect(toWhatsappNumber("052-1234567")).toBe("972521234567");
    expect(toWhatsappNumber("+972 52 123 4567")).toBe("972521234567");
    expect(toWhatsappNumber("+972 052 123 4567")).toBe("972521234567");
    expect(toWhatsappNumber("12345")).toBeNull();
  });
  it("opens the customer's chat for the owner with the order number and total", () => {
    const link = ownerToCustomerLink(order)!;
    expect(link.startsWith("https://wa.me/972521234567?text=")).toBe(true);
    const text = decodeURIComponent(link.split("text=")[1]!);
    expect(text).toContain("#1042");
    expect(text).toContain("₪264.00");
  });
  it("sends the customer's order details to the owner's number 0539419361", () => {
    const link = customerToOwnerLink(order);
    expect(link.startsWith("https://wa.me/972539419361?text=")).toBe(true);
    const text = decodeURIComponent(link.split("text=")[1]!);
    for (const part of ["#1042", "שרה", "052-1234567", "הרצל 1, בני ברק", "מטפחת פרימיום (שחור) × 2", "₪264.00"]) expect(text).toContain(part);
  });
});
