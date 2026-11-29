import { describe, expect, it } from "vitest";
import { hostedPaymentContactSchema, hostedPaymentUrlSchema, prepareHostedPaymentEmail } from "./hostedPayment";

const savedOrder = {
  orderNumber: "1234",
  customerName: "לקוחה",
  customerEmail: " Customer@Example.com ",
  total: 235.5,
  paymentUrl: "https://payments.example.com/pay?session=existing-session",
  kind: "order",
};

describe("hosted payment preparation", () => {
  it("requires only name, email and phone, not card details", () => {
    expect(hostedPaymentContactSchema.parse({ name: " לקוחה ", email: " Customer@Example.com ", phone: "053-941-9361" })).toEqual({ name: "לקוחה", email: "customer@example.com", phone: "053-941-9361" });
  });
  it.each(["name", "email", "phone"])("requires the customer's %s", (field) => {
    expect(hostedPaymentContactSchema.safeParse({ name: "לקוחה", email: "customer@example.com", phone: "0539419361", [field]: "" }).success).toBe(false);
  });
  it("rejects a short or non-numeric phone", () => {
    for (const phone of ["123", "not-a-phone", "0539419361abc"]) {
      expect(hostedPaymentContactSchema.safeParse({ name: "לקוחה", email: "customer@example.com", phone }).success).toBe(false);
    }
  });
  it("cannot prepare a payment email before a real HTTPS link is supplied", () => {
    expect(() => prepareHostedPaymentEmail({ ...savedOrder, paymentUrl: "" })).toThrow();
    expect(() => prepareHostedPaymentEmail({ ...savedOrder, paymentUrl: undefined })).toThrow();
  });
  it.each(["http://payments.example.com/pay", "javascript:alert(1)", "https://user:password@payments.example.com/pay"])("rejects unsafe payment destination %s", (url) => {
    expect(hostedPaymentUrlSchema.safeParse(url).success).toBe(false);
  });
  it("keeps the exact provider URL and amount, without inventing query parameters", () => {
    const prepared = prepareHostedPaymentEmail(savedOrder);
    expect(prepared.templateData.paymentUrl).toBe("https://payments.example.com/pay?session=existing-session");
    expect(prepared.templateData.total).toBe(235.5);
    expect(prepared.recipient).toBe("customer@example.com");
  });
  it("keeps an order unpaid when its payment email is prepared", () => {
    expect(prepareHostedPaymentEmail(savedOrder).paymentStatus).toBe("pending");
  });
  it("keeps a gift card unpaid when its payment email is prepared", () => {
    expect(prepareHostedPaymentEmail({ ...savedOrder, kind: "gift_card" }).paymentStatus).toBe("pending");
  });
  it("deduplicates the same request and distinguishes order and gift-card requests", () => {
    expect(prepareHostedPaymentEmail(savedOrder).idempotencyKey).toBe("hosted-payment-order-1234");
    expect(prepareHostedPaymentEmail({ ...savedOrder, kind: "gift_card" }).idempotencyKey).toBe("hosted-payment-gift_card-1234");
  });
  it("never includes credit-card data in the contact or email payload", () => {
    expect(prepareHostedPaymentEmail({ ...savedOrder, card: { number: "4111111111111111", cvv: "123" } }).templateData).toEqual({ ...savedOrder, customerEmail: "customer@example.com" });
    expect(hostedPaymentContactSchema.parse({ name: "לקוחה", email: "customer@example.com", phone: "0539419361", card: "4111111111111111" })).toEqual({ name: "לקוחה", email: "customer@example.com", phone: "0539419361" });
  });
  it.each([NaN, Infinity, -1, 0, 235.555])("rejects invalid payable amount %s", (total) => {
    expect(() => prepareHostedPaymentEmail({ ...savedOrder, total })).toThrow();
  });
});