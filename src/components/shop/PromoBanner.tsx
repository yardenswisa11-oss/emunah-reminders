import { Sparkles, Tag } from "lucide-react";
import { PROMO_PERCENT } from "@/lib/promo";

// Launch promo banner — 20% off premium & combined scarves.
export const PromoBanner = ({ compact = false }: { compact?: boolean }) => {
  return (
    <div
      dir="rtl"
      className={`relative overflow-hidden border-y border-gold/40 bg-gradient-to-l from-black via-[#1a1208] to-black ${
        compact ? "py-2" : "py-3 md:py-4"
      }`}
    >
      <div className="pointer-events-none absolute inset-0 -translate-x-full animate-[shimmer_3s_ease-in-out_infinite] bg-gradient-to-l from-transparent via-gold/15 to-transparent" />

      <div className="relative max-w-7xl mx-auto px-4 flex items-center justify-center gap-2 md:gap-3 flex-wrap text-center">
        <span className="flex items-center gap-1.5 rounded-full bg-gradient-gold px-3 py-1 text-[10px] md:text-xs font-shop font-extrabold text-black shadow-gold tracking-wider uppercase">
          <Sparkles className="h-3 w-3" />
          מבצע השקה
        </span>
        <p className="font-shop text-sm md:text-lg font-bold text-warm-white">
          <span className="text-2xl md:text-3xl text-gold font-extrabold mx-1">
            {PROMO_PERCENT}%
          </span>
          <span className="text-gold">הנחה</span>
        </p>
        <span className="inline-flex items-center gap-1 text-[11px] md:text-xs text-gold/90 font-shop-body">
          <Tag className="h-3 w-3" />
          על מטפחות פרימיום ומשולבות
        </span>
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
