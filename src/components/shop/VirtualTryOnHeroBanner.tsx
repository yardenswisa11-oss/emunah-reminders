import { Sparkles, Wand2, Crown } from "lucide-react";

const VirtualTryOnHeroBanner = () => {
  const open = () => window.dispatchEvent(new CustomEvent("open-virtual-tryon"));
  return (
    <section dir="rtl" className="px-3 sm:px-4 pt-4">
      <button
        onClick={open}
        className="group relative block w-full max-w-6xl mx-auto overflow-hidden rounded-3xl border-2 border-gold/60 bg-gradient-to-l from-black via-[#1a1208] to-black shadow-2xl hover:shadow-[0_20px_60px_-15px_hsl(var(--gold)/0.6)] transition-all"
      >
        {/* shimmer */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-gold/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />

        <div className="relative flex flex-col sm:flex-row items-center gap-4 sm:gap-6 p-5 sm:p-7 text-right">
          <div className="flex-shrink-0 relative">
            <div className="absolute inset-0 rounded-full bg-gold/30 blur-2xl animate-pulse" />
            <div className="relative h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-gradient-to-br from-gold via-yellow-300 to-gold flex items-center justify-center shadow-gold-lg border-2 border-yellow-200/70">
              <Wand2 className="h-10 w-10 sm:h-12 sm:w-12 text-black" strokeWidth={2.5} />
            </div>
          </div>

          <div className="flex-1 min-w-0 text-center sm:text-right">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 border border-gold/50 text-gold text-[10px] sm:text-xs tracking-[0.2em] mb-2">
              <Crown className="h-3 w-3" /> בלעדי · ראשונים בישראל
            </div>
            <h2 className="font-shop text-xl sm:text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-l from-gold via-yellow-200 to-gold leading-tight">
              מדידה וירטואלית AI — האתר היחיד
            </h2>
            <p className="mt-1.5 text-warm-white/85 text-xs sm:text-sm md:text-base leading-snug">
              צלמי את עצמך, בחרי מטפחת — וקבלי תוך שניות תצוגה מדויקת איך היא נראית עלייך.
            </p>
          </div>

          <div className="flex-shrink-0">
            <span className="inline-flex items-center gap-2 rounded-full bg-gradient-to-l from-gold to-yellow-300 text-black font-shop font-black px-5 py-2.5 sm:px-6 sm:py-3 text-sm sm:text-base shadow-gold hover:shadow-gold-lg transition-shadow">
              <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
              נסי עכשיו — חינם
            </span>
          </div>
        </div>
      </button>
    </section>
  );
};

export default VirtualTryOnHeroBanner;
