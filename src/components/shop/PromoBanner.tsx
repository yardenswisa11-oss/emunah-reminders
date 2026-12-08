import { LAUNCH_PERCENT } from "@/lib/promo";
import { Button } from "@/components/ui/button";

const LAUNCH_LINES = ["משולבות", "עיצוב מיוחד", "פרימיום"];

// Launch promo banner — a clean, modern card: one soft glow, a bold discount tile
// and clear copy. No stripes, ornamental frames or moving effects.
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
      <div className="relative mx-auto max-w-6xl px-3 md:px-4">
        <div className="relative overflow-hidden rounded-3xl border border-gold-light/25 bg-navy-deep shadow-gold-lg">
          {/* A single soft glow behind the discount */}
          <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-gold/20 blur-3xl md:-right-10 md:-top-24 md:h-96 md:w-96" />

          <div className="relative grid grid-cols-[4.75rem_1fr] items-center gap-3 px-4 py-3 md:grid-cols-[14rem_1fr] md:gap-12 md:px-12 md:py-10">
            {/* Discount tile */}
            <div className="flex aspect-square w-full flex-col items-center justify-center rounded-2xl border border-gold-light/25 bg-gold/10 backdrop-blur-sm md:rounded-[2rem]">
              <span className="font-shop text-[1.75rem] font-extrabold leading-none tracking-tight text-promo-highlight md:text-8xl">
                {LAUNCH_PERCENT}%
              </span>
              <span className="mt-1 font-shop text-[10px] font-semibold tracking-[0.2em] text-gold-light md:mt-3 md:text-sm md:tracking-[0.3em]">
                הנחה
              </span>
            </div>

            {/* Copy */}
            <div className="min-w-0 text-right">
              <span className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-gold-light/30 bg-gold/10 px-2.5 py-0.5 font-shop text-[10px] font-semibold text-gold-light md:mb-4 md:gap-2 md:px-4 md:py-1.5 md:text-xs">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-promo-highlight" />
                מבצע השקה
              </span>

              <h1 className="font-shop text-[1.3rem] font-extrabold leading-[1.1] tracking-tight text-warm-white md:text-5xl lg:text-6xl">
                באמונה שלמה
                <span className="block text-gold-light md:mt-1">מטפחות מעוצבות</span>
              </h1>

              <p className="mt-1 font-shop-body text-sm leading-snug text-warm-white md:mt-3 md:text-base md:leading-relaxed">
                על כל המטפחות בקולקציות הנבחרות
              </p>

              <div className="mt-2 flex gap-1.5 overflow-x-auto md:mt-4 md:flex-wrap md:gap-2">
                {LAUNCH_LINES.map((name) => (
                  <span key={name} className="shrink-0 whitespace-nowrap rounded-full border border-gold-light/30 bg-gold/10 px-2.5 py-0.5 font-shop text-xs font-semibold text-gold-light md:px-4 md:py-1.5 md:text-sm">
                    {name}
                  </span>
                ))}
              </div>

              <div className="mt-2 flex items-center gap-2 md:mt-6 md:gap-4">
                <Button
                  variant="secondary"
                  type="button"
                  onClick={scrollToProducts}
                  className="group inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-gold-light px-4 font-shop text-xs font-bold text-primary-foreground transition-all hover:scale-[1.02] hover:bg-gold-light md:h-12 md:px-8 md:text-sm"
                >
                  לבחירת מטפחות
                  <span aria-hidden="true" className="transition-transform group-hover:-translate-x-1">←</span>
                </Button>
                <p className="hidden font-shop-body text-xs font-semibold text-gold-light md:block">
                  המחיר אחרי ההנחה מופיע על כל מטפחת
                </p>
                {/* On phones the note sits beside the button to keep the banner short */}
                <p className="min-w-0 font-shop-body text-[10px] leading-tight text-gold-light md:hidden">
                  * החנות רשאית להפסיק את המבצע בכל עת.
                </p>
              </div>

              <p className="mt-3 hidden font-shop-body text-[10px] text-gold-light md:block">
                * החנות רשאית להפסיק את המבצע בכל עת.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PromoBanner;
