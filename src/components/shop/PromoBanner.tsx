import { Sparkles, Tag, Flame } from "lucide-react";

// Eye-catching launch promo banner
// 1) Permanent: 3 scarves from SALE for ₪100 (highlighted)
// 2) Launch: 2 premium / mixed scarves for ₪250
export const PromoBanner = ({ compact = false }: { compact?: boolean }) => {
  return (
    <div
      dir="rtl"
      className={`relative overflow-hidden border-y border-gold/40 bg-gradient-to-l from-black via-[#1a1208] to-black ${
        compact ? "py-2" : "py-3 md:py-4"
      }`}
    >
      {/* moving shimmer */}
      <div className="pointer-events-none absolute inset-0 -translate-x-full animate-[shimmer_3s_ease-in-out_infinite] bg-gradient-to-l from-transparent via-gold/15 to-transparent" />

      <div className="relative max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-center gap-2 md:gap-6 text-center">
        {/* Permanent sale promo — HIGHLIGHTED */}
        <div className="flex items-center gap-2 md:gap-3 rounded-full border-2 border-gold bg-gradient-to-l from-gold/20 via-gold/5 to-gold/20 px-3 py-1.5 shadow-gold">
          <span className="flex items-center gap-1 rounded-full bg-gradient-gold px-2.5 py-0.5 text-[10px] md:text-xs font-shop font-extrabold text-black tracking-wider uppercase">
            <Flame className="h-3 w-3" />
            מבצע קבוע · סייל
          </span>
          <p className="font-shop text-sm md:text-lg font-bold text-warm-white">
            <span className="text-gold">3 מטפחות</span> ב-
            <span className="text-2xl md:text-3xl text-gold font-extrabold mx-1">₪100</span>
          </p>
        </div>

        {/* Launch promo */}
        <div className="flex items-center gap-2 md:gap-3 flex-wrap justify-center">
          <span className="flex items-center gap-1.5 rounded-full bg-gradient-gold px-3 py-1 text-[10px] md:text-xs font-shop font-extrabold text-black shadow-gold tracking-wider uppercase">
            <Sparkles className="h-3 w-3" />
            מבצע השקה
          </span>
          <p className="font-shop text-sm md:text-lg font-bold text-warm-white">
            <span className="text-gold">2 מטפחות</span> ב-
            <span className="text-2xl md:text-3xl text-gold font-extrabold mx-1">₪250</span>
          </p>
          <span className="inline-flex items-center gap-1 text-[11px] md:text-xs text-gold/90 font-shop-body">
            <Tag className="h-3 w-3" />
            על מטפחות פרימיום ומשולבות
          </span>
        </div>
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
