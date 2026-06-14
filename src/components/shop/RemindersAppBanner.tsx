import { Bell, Smartphone, ArrowLeft } from "lucide-react";

export const RemindersAppBanner = () => {
  return (
    <a
      href="https://bemunashlema.co.il/"
      target="_blank"
      rel="noopener noreferrer"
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
            <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 border border-gold/40 px-2.5 py-0.5 text-[10px] tracking-wider uppercase text-gold font-shop font-semibold">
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

        <div className="flex-shrink-0 hidden sm:flex items-center justify-center w-10 h-10 rounded-full border border-gold/40 text-gold group-hover:bg-gold/15 group-hover:scale-110 transition-all">
          <ArrowLeft className="w-5 h-5" />
        </div>
      </div>
    </a>
  );
};

export default RemindersAppBanner;
