import { Crown, Sparkles } from "lucide-react";
import { LAUNCH_PERCENT } from "@/lib/promo";

const LAUNCH_LINES = ["מטפחות משולבות", "מטפחות בעיצוב מיוחד", "מטפחות פרימיום"];

// Launch promo banner — flat % off the launch categories. Highlighted at the top of the shop.
export const PromoBanner = ({ compact = false }: { compact?: boolean }) => {
  const scrollToProducts = () => {
    const el = document.getElementById("products") || document.getElementById("shop-products");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    else window.scrollTo({ top: window.innerHeight * 0.9, behavior: "smooth" });
  };

  return (
    <div
      dir="rtl"
      className={`relative overflow-hidden border-y-2 border-gold/70 bg-gradient-to-l from-black via-[#1a1208] to-black ${
        compact ? "py-3" : "py-5 md:py-7"
      }`}
    >
      <div className="pointer-events-none absolute inset-0 -translate-x-full animate-[shimmer_3s_ease-in-out_infinite] bg-gradient-to-l from-transparent via-gold/20 to-transparent" />
      <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-40 w-[70%] rounded-full bg-gold/15 blur-3xl" />

      <div className="relative max-w-7xl mx-auto px-4 flex flex-col items-center gap-3 md:gap-4 text-center">
        <span className="flex items-center gap-1.5 rounded-full bg-gradient-gold px-4 py-1.5 text-xs md:text-sm font-shop font-extrabold text-black shadow-gold tracking-wider animate-pulse">
          <Crown className="h-4 w-4" />
          מבצע השקה
        </span>

        <h2 className="font-shop text-2xl md:text-4xl font-extrabold text-warm-white leading-tight">
          לרגל ההשקה — <span className="text-promo-highlight">{LAUNCH_PERCENT}% הנחה!</span>
        </h2>

        <div className="grid grid-cols-3 gap-2 md:gap-4 w-full max-w-2xl">
          {LAUNCH_LINES.map((name) => (
            <div
              key={name}
              className="rounded-2xl border border-gold/60 bg-black/60 px-2 py-3 md:py-4 shadow-gold"
            >
              <p className="font-shop text-2xl md:text-4xl font-extrabold text-promo-highlight leading-none">{LAUNCH_PERCENT}%</p>
              <p className="mt-1 text-[11px] md:text-sm font-shop-body text-warm-white/90">{name}</p>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={scrollToProducts}
          className="h-11 md:h-12 px-8 rounded-full bg-gradient-gold text-black font-shop font-bold shadow-gold hover:shadow-gold-lg transition-all"
        >
          לבחירת מטפחות ←
        </button>

        <p className="inline-flex items-center gap-1 text-[11px] md:text-xs text-gold/90 font-shop-body">
          <Sparkles className="h-3 w-3" />
          המחיר אחרי ההנחה כבר מופיע על כל מטפחת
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
