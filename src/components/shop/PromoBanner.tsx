import { LAUNCH_PERCENT } from "@/lib/promo";
import { Crown } from "lucide-react";

/** Short, prominent launch message directly above the shop video. */
const PromoBanner = () => (
  <section
    dir="rtl"
    aria-label={`מבצע השקה: ${LAUNCH_PERCENT}% הנחה על מטפחות הערב`}
    className="relative overflow-hidden border-y border-gold-light/50 bg-gradient-gold px-4 py-4 text-center text-black shadow-gold md:py-5"
  >
    <div className="mx-auto flex max-w-5xl items-center justify-center gap-3">
      <Crown aria-hidden="true" className="hidden h-8 w-8 shrink-0 sm:block md:h-10 md:w-10" strokeWidth={1.8} />
      <h1 className="font-shop font-extrabold leading-tight tracking-normal">
        <span className="block text-lg md:text-2xl">מבצע השקה</span>
        <span className="mt-0.5 block text-2xl sm:text-3xl md:text-4xl">
          <span dir="ltr">{LAUNCH_PERCENT}%</span> הנחה על מטפחות הערב
        </span>
      </h1>
      <Crown aria-hidden="true" className="hidden h-8 w-8 shrink-0 sm:block md:h-10 md:w-10" strokeWidth={1.8} />
    </div>
  </section>
);

export default PromoBanner;
