import { Crown, Sparkles, Star } from "lucide-react";
import { LAUNCH_PERCENT } from "@/lib/promo";

const LAUNCH_LINES = ["משולבות", "עיצוב מיוחד", "פרימיום"];

// Launch promo banner — flat % off the launch categories. Highlighted at the top of the shop.
export const PromoBanner = ({ compact = false }: { compact?: boolean }) => {
  const scrollToProducts = () => {
    const el = document.getElementById("products") || document.getElementById("shop-products");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    else window.scrollTo({ top: window.innerHeight * 0.9, behavior: "smooth" });
  };

  return (
    <div dir="rtl" className={`relative overflow-hidden bg-black ${compact ? "py-3" : "py-3 md:py-10"}`}>
      <div className="relative max-w-6xl mx-auto px-4">
        <div className="relative overflow-hidden rounded-[2rem] p-[1.5px] bg-gradient-gold shadow-gold-lg">
          <div className="relative overflow-hidden rounded-[calc(2rem-1.5px)] bg-black">
            {/* glows + pattern */}
            <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-promo-highlight/20 blur-3xl" />
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.07]"
              style={{ backgroundImage: "radial-gradient(hsl(var(--gold)) 1px, transparent 1px)", backgroundSize: "18px 18px" }}
            />
            <div className="pointer-events-none absolute inset-0 -translate-x-full animate-[promoShimmer_4s_ease-in-out_infinite] bg-gradient-to-l from-transparent via-gold/15 to-transparent" />

            <div className="relative grid grid-cols-[auto_1fr] items-center gap-3 md:gap-10 px-3 py-4 md:px-12 md:py-10">
              {/* Seal */}
              <div className="mx-auto relative h-24 w-24 md:h-52 md:w-52">
                <div className="absolute inset-0 rounded-full border border-dashed border-gold/60 animate-[spin_30s_linear_infinite]" />
                <div className="absolute inset-1.5 md:inset-3 rounded-full bg-gradient-gold p-[2px] shadow-gold-lg">
                  <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-black">
                    <Crown className="hidden md:block h-6 w-6 text-gold mb-1" />
                    <span className="font-shop font-black leading-none text-promo-highlight text-3xl md:text-7xl drop-shadow-[0_0_18px_hsl(var(--promo-highlight)/0.55)]">
                      {LAUNCH_PERCENT}%
                    </span>
                    <span className="font-shop text-[10px] md:text-sm tracking-[0.3em] text-gold">הנחה</span>
                  </div>
                </div>
                <Star className="absolute top-2 left-4 h-4 w-4 fill-gold text-gold animate-pulse" />
                <Sparkles className="absolute bottom-3 right-2 h-5 w-5 text-gold-light animate-pulse" />
              </div>

              {/* Text */}
              <div className="text-right">
                <div className="hidden md:flex items-center justify-start gap-3 mb-3">
                  <span className="h-px w-8 bg-gradient-to-l from-gold to-transparent" />
                  <span className="font-shop text-xs md:text-sm tracking-[0.35em] text-gold">מבצע השקה</span>
                  <span className="h-px w-8 bg-gradient-to-r from-gold to-transparent" />
                </div>
                <h2 className="font-shop text-lg md:text-5xl font-extrabold leading-tight text-warm-white">
                  לרגל ההשקה{" "}
                  <span className="bg-gradient-gold bg-clip-text text-transparent">מתחדשות בסטייל</span>
                </h2>
                <p className="mt-1 md:mt-3 font-shop-body text-xs md:text-base text-warm-white/80">
                  <span className="font-bold text-promo-highlight">{LAUNCH_PERCENT}% הנחה</span> על כל המטפחות בקולקציות:
                </p>

                <div className="hidden md:flex mt-4 flex-wrap justify-start gap-2">
                  {LAUNCH_LINES.map((name) => (
                    <span key={name} className="rounded-full border border-gold/50 bg-gold/10 px-4 py-1.5 font-shop text-sm text-gold-light">
                      ✦ {name}
                    </span>
                  ))}
                </div>

                <div className="mt-2 md:mt-6 flex flex-row items-center gap-3">
                  <button
                    type="button"
                    onClick={scrollToProducts}
                    className="group h-9 md:h-12 px-5 md:px-9 text-sm md:text-base rounded-full bg-gradient-gold text-black font-shop font-bold shadow-gold hover:shadow-gold-lg hover:scale-[1.03] transition-all"
                  >
                    לבחירת מטפחות <span className="inline-block transition-transform group-hover:-translate-x-1">←</span>
                  </button>
                  <p className="hidden md:inline-flex items-center gap-1 text-xs text-gold/90 font-shop-body">
                    <Sparkles className="h-3 w-3" />
                    המחיר אחרי ההנחה כבר מופיע על כל מטפחת
                  </p>
                </div>
                <p className="mt-2 text-[10px] md:text-xs text-warm-white/50 font-shop-body">
                  * החנות רשאית להפסיק את המבצע בכל עת.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`@keyframes promoShimmer{0%{transform:translateX(-100%)}60%,100%{transform:translateX(100%)}}`}</style>
    </div>
  );
};

export default PromoBanner;
