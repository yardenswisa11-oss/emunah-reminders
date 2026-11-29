import { Link2, Mail, ShieldCheck } from "lucide-react";

type Props = {
  variant?: "full" | "compact";
  className?: string;
};

/** Provider-neutral payment information while hosted checkout awaits connection. */
const PaymentMethods = ({ variant = "full", className = "" }: Props) => (
  <section
    aria-label="אמצעי תשלום"
    dir="rtl"
    className={`${variant === "full" ? "border-y border-gold/25 bg-card/50 py-5 px-4" : "text-center"} ${className}`}
  >
    <div className={`mb-4 flex items-center gap-2 text-gold ${variant === "compact" ? "justify-center" : ""}`}>
      <Link2 className="h-4 w-4" aria-hidden="true" />
      <h3 className="font-shop-body text-sm font-medium">תשלום בקישור — בקרוב</h3>
    </div>
    <div className={`flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted-foreground ${variant === "compact" ? "justify-center" : ""}`}>
      <span className="flex items-center gap-2"><Mail className="h-5 w-5 shrink-0 text-gold" aria-hidden="true" />קישור לתשלום במייל</span>
      <span className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 shrink-0 text-gold" aria-hidden="true" />ללא הזנת פרטי אשראי באתר</span>
    </div>
    <p className="mt-3 font-shop-body text-xs leading-relaxed text-foreground/70">
      לאחר פתיחת ההזמנות, קישור לתשלום יישלח למייל שהזנת בהזמנה. התשלום עדיין אינו זמין.
    </p>
    {variant === "full" && (
      <p className="mt-2 text-[11px] leading-relaxed text-foreground/60">
        📦 משלוח חינם בקנייה מעל 450 ₪ לכל הארץ.
      </p>
    )}
  </section>
);

export default PaymentMethods;