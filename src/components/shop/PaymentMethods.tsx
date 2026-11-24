import { CreditCard } from "lucide-react";

type Props = {
  variant?: "full" | "compact";
  className?: string;
};

/** Payment brands are informational, not security or compliance certifications. */
const PaymentMethods = ({ variant = "full", className = "" }: Props) => (
  <section
    aria-label="אמצעי תשלום"
    dir="rtl"
    className={`${variant === "full" ? "border-y border-gold/25 bg-card/50 py-5 px-4" : "text-center"} ${className}`}
  >
    <div className={`mb-4 flex items-center gap-2 text-gold ${variant === "compact" ? "justify-center" : ""}`}>
      <CreditCard className="h-4 w-4" aria-hidden="true" />
      <h3 className="font-shop-body text-sm font-medium">אפשר לשלם בכרטיס אשראי</h3>
    </div>
    <div className={`flex flex-wrap items-center gap-3 ${variant === "compact" ? "justify-center" : ""}`} dir="ltr">
      <div aria-label="Visa" role="img" className="payment-brand flex h-12 w-24 items-center justify-center rounded-md border border-gold/20 bg-payment-surface">
        <span className="text-payment-visa text-2xl font-black italic">VISA</span>
      </div>
      <div aria-label="Mastercard" role="img" className="payment-brand flex h-12 w-24 flex-col items-center justify-center rounded-md border border-gold/20 bg-payment-surface">
        <svg viewBox="0 0 64 38" className="h-7 w-12" aria-hidden="true">
          <circle cx="23" cy="19" r="18" className="fill-payment-mastercard-red" />
          <circle cx="41" cy="19" r="18" className="fill-payment-mastercard-orange" fillOpacity="0.9" />
        </svg>
        <span className="text-payment-ink text-[9px] font-semibold leading-none">mastercard</span>
      </div>
      <div aria-label="ישראכרט" role="img" className="payment-brand flex h-12 w-24 flex-col items-center justify-center rounded-md border border-gold/20 bg-payment-surface" dir="rtl">
        <span className="text-payment-visa font-body text-lg font-bold leading-tight">ישראכרט</span>
        <span className="text-payment-ink text-[9px] leading-tight">סליקה ידנית</span>
      </div>
    </div>
    <p className="mt-3 font-shop-body text-xs leading-relaxed text-foreground/70">
      סליקה ידנית באמצעות ישראכרט · התשלום מתואם לאחר שליחת ההזמנה
    </p>
    {variant === "full" && (
      <p className="mt-2 text-[11px] leading-relaxed text-foreground/60">
        📦 משלוח חינם בקניה מעל 450 ₪ לכל הארץ. ניצור איתך קשר לתיאום תשלום ומשלוח לאחר השליחה.
      </p>
    )}
  </section>
);

export default PaymentMethods;