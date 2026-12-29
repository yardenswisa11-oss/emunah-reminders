import { Truck } from "lucide-react";

type FreeShippingBarProps = {
  /** Cart amount the offer is measured against. */
  total: number;
  /** Amount that unlocks free delivery; the bar hides while the offer is off. */
  threshold: number | null;
  className?: string;
};

/** Shared by the cart drawer and the checkout so both promise the same offer. */
const FreeShippingBar = ({ total, threshold, className = "" }: FreeShippingBarProps) => {
  if (!threshold || threshold <= 0) return null;

  const remaining = Math.max(0, Math.ceil(threshold - total));
  const progress = Math.min(100, Math.max(0, (total / threshold) * 100));

  return (
    <div
      className={`rounded-lg border border-gold/30 bg-black/40 p-3 text-right space-y-2 ${className}`}
      aria-label="התקדמות למשלוח חינם"
    >
      <div className="flex items-center gap-2 text-sm text-warm-white/90">
        <Truck className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
        {remaining > 0 ? (
          <span>הוסיפי עוד <strong className="text-gold">{remaining} ₪</strong> וקבלי משלוח חינם עד הבית</span>
        ) : (
          <span className="font-bold text-gold">מזל טוב! זכית במשלוח חינם 📦</span>
        )}
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-gold/15"
        role="progressbar"
        aria-label="התקדמות למשלוח חינם"
        aria-valuemin={0}
        aria-valuemax={threshold}
        aria-valuenow={Math.min(threshold, Math.max(0, total))}
      >
        <div className="h-full rounded-full bg-gradient-gold transition-[width] duration-300" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
};

export default FreeShippingBar;
