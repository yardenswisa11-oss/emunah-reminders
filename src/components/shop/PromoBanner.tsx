import { Crown, Gem, Sparkles } from "lucide-react";
import { LAUNCH_PERCENT } from "@/lib/promo";
import { Button } from "@/components/ui/button";

const LAUNCH_LINES = ["משולבות", "עיצוב מיוחד", "פרימיום"];

// Launch promo banner — a compact, jewellery-inspired champagne-gold design.
// On phones the extra frames, corners, texture and shimmer are hidden to keep it calm.
export const PromoBanner = ({ compact = false }: { compact?: boolean }) => {
  const scrollToProducts = () => {
    const el = document.getElementById("products") || document.getElementById("shop-products");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    else window.scrollTo({ top: window.innerHeight * 0.9, behavior: "smooth" });
  };

  return (
    <section
      dir="rtl"
      aria-label="מבצע השקה"
      className={`relative isolate overflow-hidden bg-navy-deep ${compact ? "py-2" : "py-1.5 md:py-8"}`}
    >
      <div className="pointer-events-none absolute inset-0 bg-divine-glow opacity-70" />
      <div className="relative mx-auto max-w-6xl px-3 md:px-4">
        <div className="relative overflow-hidden rounded-[1.75rem] bg-gradient-gold p-px shadow-gold-lg">
          <div className="relative overflow-hidden rounded-[calc(1.75rem-1px)] border border-gold-light/20 bg-navy-deep">
            {/* Fine inner frame and jewellery-like corner details */}
            <div className="pointer-events-none hidden md:block absolute inset-1.5 rounded-[1.45rem] border border-gold/20 md:inset-2" />
            <div className="pointer-events-none hidden md:block absolute right-3 top-3 h-5 w-5 border-r border-t border-gold-light/70 md:h-8 md:w-8" />
            <div className="pointer-events-none hidden md:block absolute left-3 top-3 h-5 w-5 border-l border-t border-gold-light/70 md:h-8 md:w-8" />
            <div className="pointer-events-none hidden md:block absolute bottom-3 right-3 h-5 w-5 border-b border-r border-gold-light/70 md:h-8 md:w-8" />
            <div className="pointer-events-none hidden md:block absolute bottom-3 left-3 h-5 w-5 border-b border-l border-gold-light/70 md:h-8 md:w-8" />

            <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-gold/15 blur-3xl" />
            <div className="pointer-events-none hidden md:block absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-gold-dark/20 blur-3xl" />
            <div
              className="pointer-events-none hidden md:block absolute inset-0 opacity-[0.055]"
              style={{
                backgroundImage: "repeating-linear-gradient(115deg, hsl(var(--gold)) 0, hsl(var(--gold)) 1px, transparent 1px, transparent 12px)",
              }}
            />
            <div className="pointer-events-none hidden md:block absolute inset-y-0 -left-1/2 w-1/2 animate-[promoShimmer_7s_ease-in-out_infinite] bg-gradient-to-l from-transparent via-gold-light/10 to-transparent" />

            <div className="relative grid grid-cols-[4.5rem_1fr] items-center gap-3 px-4 py-3 md:grid-cols-[13rem_1fr] md:gap-10 md:px-14 md:py-9">
              {/* Medallion */}
              <div className="relative mx-auto flex h-[4.5rem] w-[4.5rem] items-center justify-center md:h-48 md:w-48">
                <div className="absolute inset-0 rounded-full border border-gold/40" />
                <div className="hidden md:block absolute inset-1 rounded-full border border-dashed border-gold-light/35 md:inset-2" />
                <div className="absolute inset-1.5 rounded-full bg-gradient-gold p-px shadow-gold md:inset-4">
                  <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-full border border-gold-light/25 bg-navy-deep">
                    <div className="absolute inset-0 bg-divine-glow opacity-80" />
                    <Crown className="relative mb-0.5 hidden h-5 w-5 text-gold-light md:block" strokeWidth={1.25} />
                    <span className="relative font-display text-[1.6rem] font-bold leading-none text-promo-highlight drop-shadow-[0_0_16px_hsl(var(--promo-highlight)/0.4)] md:text-7xl">
                      {LAUNCH_PERCENT}%
                    </span>
                    <span className="relative mt-0.5 font-shop text-[9px] font-semibold tracking-[0.2em] md:mt-1 md:tracking-[0.28em] text-gold-light md:text-xs">הנחה</span>
                  </div>
                </div>
                <Gem className="hidden md:block absolute -right-0.5 top-1/2 h-3 w-3 -translate-y-1/2 fill-navy-deep text-gold-light md:-right-1 md:h-5 md:w-5" strokeWidth={1.25} />
                <Gem className="hidden md:block absolute -left-0.5 top-1/2 h-3 w-3 -translate-y-1/2 fill-navy-deep text-gold-light md:-left-1 md:h-5 md:w-5" strokeWidth={1.25} />
              </div>

              {/* Editorial copy */}
              <div className="min-w-0 text-right">
                <div className="mb-1 flex items-center gap-2 md:mb-3 md:gap-3">
                  <span className="h-px w-5 bg-gradient-to-l from-gold-light to-transparent md:w-10" />
                  <span className="font-shop text-[10px] font-semibold tracking-[0.22em] text-gold-light md:text-xs md:tracking-[0.35em]">מבצע השקה</span>
                  <Sparkles className="h-3 w-3 text-gold-light md:h-4 md:w-4" strokeWidth={1.25} />
                </div>

                <h1 className="font-display text-[1.3rem] font-bold leading-[1.1] text-warm-white md:text-5xl">
                  באמונה שלמה
                  <span className="block text-gold-light md:mt-1">מטפחות מעוצבות</span>
                </h1>

                <p className="mt-1 font-shop-body text-[11px] leading-snug text-warm-white/80 md:mt-3 md:leading-relaxed md:text-base">
                  על כל המטפחות בקולקציות הנבחרות
                </p>

                <div className="mt-2 hidden flex-wrap gap-2 md:mt-4 md:flex">
                  {LAUNCH_LINES.map((name) => (
                    <span key={name} className="rounded-full border border-gold/35 bg-gold/[0.06] px-4 py-1.5 font-shop text-sm font-semibold text-gold-light">
                      {name}
                    </span>
                  ))}
                </div>

                <div className="mt-2 flex items-center gap-2 md:mt-5 md:gap-3">
                  <Button
                    variant="secondary"
                    type="button"
                    onClick={scrollToProducts}
                    className="group inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-gold-light px-4 md:h-11 font-shop text-xs font-bold text-primary-foreground shadow-gold transition-all hover:bg-gold-light hover:scale-[1.02] hover:shadow-gold-lg md:px-7 md:text-sm"
                  >
                    לבחירת מטפחות
                    <span aria-hidden="true" className="transition-transform group-hover:-translate-x-1">←</span>
                  </Button>
                  <p className="hidden items-center gap-1.5 font-shop-body text-xs font-semibold text-gold-light md:flex">
                    <Gem className="h-3.5 w-3.5" strokeWidth={1.25} />
                    המחיר אחרי ההנחה מופיע על כל מטפחת
                  </p>
                  {/* On phones the note sits beside the button to keep the banner short */}
                  <p className="min-w-0 font-shop-body text-[10px] leading-tight text-gold-light md:hidden">
                    * החנות רשאית להפסיק את המבצע בכל עת.
                  </p>
                </div>

                <p className="mt-2 hidden font-shop-body text-[10px] text-gold-light md:block">
                  * החנות רשאית להפסיק את המבצע בכל עת.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`@keyframes promoShimmer{0%,20%{transform:translateX(0)}70%,100%{transform:translateX(300%)}}`}</style>
    </section>
  );
};

export default PromoBanner;
