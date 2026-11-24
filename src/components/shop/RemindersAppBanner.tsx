import { installRemindersApp } from "@/lib/installApp";
import { Bell, Smartphone } from "lucide-react";

export const RemindersAppBanner = () => {
  return (
    <button
      type="button"
      onClick={() => void installRemindersApp()}
      dir="rtl"
      className="group relative block w-full overflow-hidden rounded-2xl border border-gold/30 bg-gradient-to-l from-gold/10 via-black to-gold/10 hover:shadow-gold-lg transition-all duration-500 mb-8"
    >
      <div className="pointer-events-none absolute inset-0 opacity-[0.07] bg-[radial-gradient(circle_at_top_right,hsl(var(--gold))_0%,transparent_60%)]" />
      <div className="pointer-events-none absolute -top-px inset-x-0 h-px bg-gradient-to-l from-transparent via-gold/70 to-transparent" />

      <div className="relative flex items-center gap-4 p-4 md:p-5">
        <div className="flex-shrink-0 w-12 h-12 md:w-14 md:h-14 rounded-xl bg-gradient-to-br from-gold/25 to-gold/5 border border-gold/40 flex items-center justify-center shadow-inner">
          <Bell className="w-6 h-6 md:w-7 md:h-7 text-gold" strokeWidth={2} />
        </div>

        <div className="flex-1 min-w-0 text-right">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-gold/20 border border-gold/60 px-2.5 py-0.5 text-[10px] tracking-wider uppercase text-gold-light font-shop font-bold">
              <Smartphone className="h-3 w-3" />
              אפליקציה חינם
            </span>
          </div>
          <h3 className="font-shop text-base md:text-lg font-bold text-warm-white leading-tight">
            הורידי את אפליקציית התזכורות של באמונה שלמה
          </h3>
          <p className="text-xs md:text-sm text-warm-white/70 mt-0.5 leading-snug font-shop-body">
            תזכורות יומיות ללימוד, תפילה, ספירת העומר, ראש חודש ועוד — ישירות לטלפון שלך
          </p>
        </div>

        <div className="flex-shrink-0 flex items-center justify-center h-10 px-4 rounded-full bg-gradient-gold text-black border border-gold-dark/60 shadow-gold group-hover:brightness-110 group-hover:scale-110 transition-all">
          <span className="font-shop text-sm font-black text-black whitespace-nowrap px-1">התקנה</span>
        </div>
      </div>
    </button>
  );
};

export default RemindersAppBanner;
