import { MessageCircle, ShieldCheck } from "lucide-react";

type Props = {
  variant?: "full" | "compact";
  className?: string;
};

const tile = "payment-brand flex h-11 w-[4.5rem] items-center justify-center rounded-md border border-gold/20 bg-payment-surface";

/**
 * Ways to pay through the payment link the owner sends on WhatsApp.
 * Informational brand marks only — not security or compliance certifications.
 */
const PaymentMethods = ({ variant = "full", className = "" }: Props) => {
  const center = variant === "compact" ? "justify-center" : "";
  return (
    <section
      aria-label="אמצעי תשלום"
      dir="rtl"
      className={`${variant === "full" ? "border-y border-gold/25 bg-card/50 py-5 px-4" : "text-center"} ${className}`}
    >
      <div className={`mb-3 flex items-center gap-2 text-gold ${center}`}>
        <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        <h3 className="font-shop-body text-sm font-bold">לא מזינים פרטי אשראי באתר</h3>
      </div>
      <p className={`mb-4 flex items-start gap-2 font-shop-body text-sm leading-relaxed text-foreground/85 ${center}`}>
        <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-whatsapp" aria-hidden="true" />
        <span>אחרי ההזמנה נשלח אלייך בווצאפ קישור אישי לתשלום מאובטח. פרטי הכרטיס שלך לא עוברים דרך האתר ולא נשמרים בו.</span>
      </p>

      <p className={`mb-2 flex text-xs text-muted-foreground ${center}`}>אפשר לשלם בקישור באמצעות:</p>
      <div className={`flex flex-wrap items-center gap-2 ${center}`} dir="ltr">
        <div aria-label="Visa" role="img" className={tile}>
          <span className="text-payment-visa text-xl font-black italic">VISA</span>
        </div>
        <div aria-label="Mastercard" role="img" className={`${tile} flex-col`}>
          <svg viewBox="0 0 64 38" className="h-6 w-10" aria-hidden="true">
            <circle cx="23" cy="19" r="18" className="fill-payment-mastercard-red" />
            <circle cx="41" cy="19" r="18" className="fill-payment-mastercard-orange" fillOpacity="0.9" />
          </svg>
          <span className="text-payment-ink text-[8px] font-semibold leading-none">mastercard</span>
        </div>
        <div aria-label="American Express" role="img" className={`${tile} flex-col`}>
          <span className="text-payment-amex text-[9px] font-black leading-tight tracking-wide">AMERICAN</span>
          <span className="text-payment-amex text-[9px] font-black leading-tight tracking-wide">EXPRESS</span>
        </div>
        <div aria-label="ישראכרט" role="img" className={tile} dir="rtl">
          <span className="text-payment-visa font-body text-sm font-bold">ישראכרט</span>
        </div>
        <div aria-label="bit" role="img" className={tile}>
          <span className="text-payment-bit text-2xl font-black leading-none">bit</span>
        </div>
        <div aria-label="Google Pay" role="img" className={`${tile} gap-1`}>
          <span className="text-payment-amex text-lg font-bold leading-none">G</span>
          <span className="text-payment-ink text-base font-medium leading-none">Pay</span>
        </div>
        <div aria-label="Apple Pay" role="img" className={`${tile} gap-1`}>
          <svg viewBox="0 0 24 24" className="h-4 w-4 fill-payment-ink" aria-hidden="true">
            <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
          </svg>
          <span className="text-payment-ink text-base font-medium leading-none">Pay</span>
        </div>
      </div>
      {variant === "full" && (
        <p className="mt-3 text-[11px] leading-relaxed text-foreground/60">
          📦 משלוח חינם בקנייה מעל 450 ₪ לכל הארץ.
        </p>
      )}
    </section>
  );
};

export default PaymentMethods;
