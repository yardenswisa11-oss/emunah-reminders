import { Link } from "@/lib/router-compat";
import { ArrowLeft, Crown } from "lucide-react";
import { GIVING_NAME, GIVING_PATH, GIVING_PER_ORDER } from "@/lib/giving";

type Props = { className?: string };

/** Cream & gold banner for the giving project, sized like the virtual try-on banner. */
const GivingBanner = ({ className = "mt-20" }: Props) => (
  <section dir="rtl" aria-label={GIVING_NAME} className={`-mx-1 sm:mx-0 ${className}`}>
    <Link
      to={GIVING_PATH}
      className="group relative block w-full max-w-6xl mx-auto overflow-hidden rounded-3xl border-2 border-gold/60 bg-gradient-to-br from-ivory via-cream to-ivory text-ivory-foreground shadow-gold-lg transition-all hover:shadow-[0_20px_60px_-15px_hsl(var(--gold)/0.6)]"
    >
      <div className="relative flex flex-row items-center gap-3 sm:gap-6 p-4 sm:p-7 text-right">
        <div className="flex-shrink-0 flex h-24 w-20 sm:h-32 sm:w-28 items-center justify-center rounded-2xl border-2 border-gold/70 bg-ivory shadow-gold">
          <Crown className="h-10 w-10 sm:h-14 sm:w-14 text-gold-dark" aria-hidden="true" />
        </div>

        <div className="flex-1 min-w-0 text-right">
          <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-gold/15 border border-gold/50 text-gold-dark text-[10px] sm:text-xs tracking-[0.15em] font-shop font-semibold mb-1.5">
            מיזם חסד קבוע
          </div>
          <h2 className="font-shop text-lg sm:text-3xl md:text-4xl font-black leading-tight text-gold-dark">
            ״הכתר שלך – השמחה שלה״
          </h2>
          <p className="mt-1 font-shop-body text-[11px] sm:text-sm md:text-base leading-snug text-ivory-foreground/85">
            מכל קנייה באתר, {GIVING_PER_ORDER} ₪ מוקדשים למטפחות חגיגיות לכלות שזקוקות לסיוע — בלי תוספת תשלום ממך.
          </p>
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-gradient-gold px-3.5 py-1.5 sm:px-6 sm:py-3 text-xs sm:text-base font-shop font-black text-ivory-foreground shadow-gold ring-1 ring-gold-dark/30">
            למיזם החסד שלנו
            <ArrowLeft className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
          </span>
        </div>
      </div>
    </Link>
  </section>
);

export default GivingBanner;
