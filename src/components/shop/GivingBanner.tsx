import { Link } from "@/lib/router-compat";
import { ArrowLeft, Crown } from "lucide-react";
import { GIVING_NAME, GIVING_PATH, GIVING_PER_SCARF } from "@/lib/giving";

type Props = { className?: string };

/** Cream & gold banner for the giving project, shown on the shop home page. */
const GivingBanner = ({ className = "mt-20" }: Props) => (
  <section
    dir="rtl"
    aria-label={GIVING_NAME}
    className={`relative ${className} overflow-hidden rounded-3xl border border-gold/50 bg-gradient-to-br from-ivory via-cream to-ivory text-ivory-foreground shadow-gold-lg`}
  >
    {/* soft gold glows */}
    <div className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-gold/25 blur-3xl" />
    <div className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-gold/20 blur-3xl" />

    {/* fine inner frame + corner ornaments */}
    <div className="pointer-events-none absolute inset-3 rounded-[1.25rem] border border-gold/30" />
    <div className="pointer-events-none absolute top-5 right-5 h-4 w-4 border-t border-r border-gold-dark/70" />
    <div className="pointer-events-none absolute bottom-5 left-5 h-4 w-4 border-b border-l border-gold-dark/70" />

    <div className="relative flex flex-col items-center gap-4 px-6 py-10 text-center md:px-14 md:py-14">
      <span className="flex h-14 w-14 items-center justify-center rounded-full border border-gold/60 bg-ivory shadow-gold">
        <Crown className="h-7 w-7 text-gold-dark" aria-hidden="true" />
      </span>

      <span className="text-[10px] md:text-xs tracking-[0.2em] text-gold-dark font-shop font-semibold">
        מיזם חסד קבוע
      </span>

      <h2 className="font-shop text-2xl md:text-4xl lg:text-5xl font-extrabold leading-tight">
        <span aria-hidden="true">👑 </span>
        <span className="text-gradient-gold">״הכתר שלך – השמחה שלה״</span>
        <span aria-hidden="true"> 🤍</span>
      </h2>

      <div className="h-px w-20 bg-gradient-to-r from-transparent via-gold to-transparent" />

      <p className="max-w-2xl font-shop-body text-base md:text-lg leading-relaxed text-ivory-foreground/85">
        מכל מטפחת שנרכשת באתר, אנחנו מקדישות {GIVING_PER_SCARF} ₪ למימון מטפחות חגיגיות לכלות שזקוקות לסיוע —
        בלי קשר למחיר או למבצע, ובלי שום תוספת תשלום ממך.
      </p>

      <p className="max-w-xl font-shop text-sm md:text-base italic text-gold-dark">
        כי לכל כלה מגיע להרגיש מלכה ביום המיוחד שלה.
      </p>

      <Link
        to={GIVING_PATH}
        className="mt-2 inline-flex items-center gap-2 rounded-full bg-gradient-gold px-7 py-3 md:px-9 md:py-3.5 text-sm md:text-base font-shop font-bold text-ivory-foreground shadow-gold ring-1 ring-gold-dark/30 transition-all duration-300 hover:scale-105 hover:shadow-gold-lg"
      >
        למיזם החסד שלנו
        <ArrowLeft className="h-4 w-4" />
      </Link>
    </div>
  </section>
);

export default GivingBanner;
