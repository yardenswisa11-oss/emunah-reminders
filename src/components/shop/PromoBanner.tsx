import { LAUNCH_PERCENT } from "@/lib/promo";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Crown } from "lucide-react";

const LAUNCH_LINES = ["משולבות", "עיצוב מיוחד", "פרימיום"];

// Full-width launch offer; collection names wrap rather than scroll on small screens.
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
      className={`relative border-y border-gold-light/25 bg-navy-deep ${compact ? "py-4" : "py-6 md:py-10"}`}
    >
      <div className="mx-auto max-w-6xl px-5 md:px-12">
          <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-4 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-x-12 md:gap-y-5">
            <div className="flex w-full flex-col items-center justify-center border-l border-gold-light/30 py-3 pl-4 md:py-5 md:pl-10">
              <span className="font-shop text-4xl font-extrabold leading-none tracking-normal text-gold-light md:text-8xl" dir="ltr">
                {LAUNCH_PERCENT}%
              </span>
              <span className="mt-2 font-shop text-sm font-semibold tracking-normal text-gold-light md:mt-3 md:text-lg">
                הנחה
              </span>
            </div>

            {/* Copy */}
            <div className="min-w-0 text-right">
              <span className="mb-2 inline-flex items-center gap-2 font-shop text-xs font-semibold tracking-normal text-gold-light md:mb-3 md:text-sm">
                <Crown aria-hidden="true" className="size-4" strokeWidth={1.5} />
                מבצע השקה
              </span>

              <h1 className="font-shop text-2xl font-extrabold leading-tight tracking-normal text-foreground md:text-5xl lg:text-6xl">
                באמונה שלמה
                <span className="block text-gold-light md:mt-1">מטפחות מעוצבות</span>
              </h1>

              <p className="mt-2 font-shop-body text-sm leading-relaxed text-foreground md:mt-3 md:text-base">
                על כל המטפחות בקולקציות הנבחרות
              </p>

            </div>

              <div className="col-span-2 flex min-w-0 flex-wrap items-center justify-center gap-x-3 gap-y-2 border-y border-gold-light/20 py-3 md:col-span-1 md:col-start-2 md:justify-start md:gap-x-5">
                {LAUNCH_LINES.map((name) => (
                  <span key={name} className="inline-flex items-center gap-2 font-shop text-sm font-medium tracking-normal text-gold-light before:size-1 before:shrink-0 before:rotate-45 before:bg-gold md:gap-3 md:text-base">
                    {name}
                  </span>
                ))}
              </div>

              <div className="col-span-2 flex flex-wrap items-center justify-center gap-3 md:col-span-1 md:col-start-2 md:justify-start md:gap-5">
                <Button
                  variant="default"
                  type="button"
                  onClick={scrollToProducts}
                  className="group h-11 gap-3 rounded-md px-7 font-shop text-sm font-bold tracking-normal motion-reduce:transform-none md:h-12 md:px-8 md:text-base"
                >
                  לבחירת מטפחות
                  <ArrowLeft aria-hidden="true" className="transition-transform group-hover:-translate-x-1 motion-reduce:transform-none" />
                </Button>
                <p className="hidden font-shop-body text-xs font-semibold text-gold-light md:block">
                  המחיר אחרי ההנחה מופיע על כל מטפחת
                </p>
              </div>
          </div>
      </div>
    </section>
  );
};

export default PromoBanner;
