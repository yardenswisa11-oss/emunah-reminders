import { z } from "zod";

/** Preparatory contracts only. No payment sender or checkout switch is active. */
export const hostedPaymentContactSchema = z.object({
  name: z.string().trim().min(1, "נא להזין שם מלא").max(120),
  email: z.string().trim().email("נא להזין כתובת מייל תקינה").max(255).transform((value) => value.toLowerCase()),
  phone: z.string().trim().regex(/^[\d+\-\s()]+$/, "נא להזין מספר טלפון תקין")
    .refine((value) => {
      const digits = value.replace(/\D/g, "");
      return digits.length >= 9 && digits.length <= 15;
    }, "נא להזין מספר טלפון תקין"),
});

export type HostedPaymentContact = z.infer<typeof hostedPaymentContactSchema>;

export const hostedPaymentUrlSchema = z.string().trim().url().refine((value) => {
  const url = new URL(value);
  return url.protocol === "https:" && !url.username && !url.password;
}, "נדרש קישור HTTPS לתשלום ללא פרטי כניסה");

const paymentEmailSchema = z.object({
  orderNumber: z.string().trim().min(1).max(80),
  customerName: z.string().trim().min(1).max(120),
  customerEmail: hostedPaymentContactSchema.shape.email,
  total: z.number().finite().positive().refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 0.000001),
  paymentUrl: hostedPaymentUrlSchema,
  kind: z.enum(["order", "gift_card"]),
});

export type HostedPaymentEmailData = z.infer<typeof paymentEmailSchema>;

/**
 * Call only with a saved order/card and a server-owned provider link after the
 * provider integration is approved. Never use a browser-supplied total or URL.
 * This does not create provider sessions, send emails, or mark anything paid.
 */
export function prepareHostedPaymentEmail(input: unknown) {
  const data = paymentEmailSchema.parse(input);
  return {
    recipient: data.customerEmail,
    templateData: data,
    idempotencyKey: `hosted-payment-${data.kind}-${data.orderNumber}`,
    paymentStatus: "pending" as const,
  };
}