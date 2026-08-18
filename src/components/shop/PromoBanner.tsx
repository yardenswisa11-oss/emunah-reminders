import { Crown, Sparkles } from "lucide-react";
import { PROMO_TIERS } from "@/lib/promo";

// Launch promo banner — tiered discount by quantity.
export const PromoBanner = ({ compact = false }: { compact?: boolean }) => {
  return (
    <div
      dir="rtl"
      className={`relative overflow-hidden border-y border-gold/40 bg-gradient-to-l from-black via-[#1a1208] to-black ${
        compact ? "py-2.5" : "py-3 md:py-4"
      }`}
    >
      <div className="pointer-events-none absolute inset-0 -translate-x-full animate-[shimmer_3s_ease-in-out_infinite] bg-gradient-to-l from-transparent via-gold/15 to-transparent" />

      <div className="relative max-w-7xl mx-auto px-4 flex flex-col items-center gap-2 text-center">
        <div className="flex items-center gap-2 flex-wrap justify-center">
          <span className="flex items-center gap-1.5 rounded-full bg-gradient-gold px-3 py-1 text-[10px] md:text-xs font-shop font-extrabold text-black shadow-gold tracking-wider uppercase">
            <Crown className="h-3 w-3" />
            מבצע השקה
          </span>
          <p className="font-shop text-sm md:text-lg font-bold text-warm-white">
            ככל שקונים יותר — <span className="text-gold">חוסכים יותר!</span>
          </p>
        </div>

        <div className="flex items-center justify-center gap-2 md:gap-3 flex-wrap">
          {PROMO_TIERS.map((t, i) => (
            <span
              key={t.qty}
              className="rounded-full border border-gold/40 bg-black/50 px-2.5 py-1 text-[11px] md:text-sm font-shop-body text-warm-white"
            >
              {i === PROMO_TIERS.length - 1 ? `${t.qty} מטפחות ומעלה` : `${t.qty} מטפחות`}
              <span className="text-gold font-bold mx-1">← ₪{t.discount} הנחה</span>
            </span>
          ))}
        </div>

        <p className="inline-flex items-center gap-1 text-[11px] md:text-xs text-gold/90 font-shop-body">
          <Sparkles className="h-3 w-3" />
          2 מטפחות → ₪35 · 3 מטפחות → ₪70 · 4+ מטפחות → ₪105 ✨ (לא כולל מטפחות סייל)
        </p>
      </div>

      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(0%); }
          100% { transform: translateX(100%); }
        }
      `}</style>
    </div>
  );
};

export default PromoBanner;
