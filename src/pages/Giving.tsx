import { useEffect, useState } from "react";
import { Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Crown, Heart, ShieldCheck, ShoppingBag, Sparkles } from "lucide-react";
import ShopHeader from "@/components/shop/ShopHeader";
import ShopFooter from "@/components/shop/ShopFooter";
import { GIVING_NAME, GIVING_PATH, GIVING_PER_ORDER } from "@/lib/giving";

const STEPS = [
  {
    icon: ShoppingBag,
    title: "את בוחרת מטפחת שאת אוהבת",
    text: "כל קנייה באתר — מטפחות וגם נפחים, מכל דגם, בכל מחיר ובכל מבצע — היא חלק מהמיזם.",
  },
  {
    icon: Heart,
    title: `${GIVING_PER_ORDER} ₪ מוקדשים לכלה`,
    text: `מכל קנייה אנחנו מפרישות ${GIVING_PER_ORDER} ₪ לקרן המיזם. הסכום על חשבוננו — בלי שום תוספת למחיר שלך.`,
  },
  {
    icon: Crown,
    title: "כלה מרגישה מלכה",
    text: "מהסכום שנצבר אנחנו מעניקות מטפחות חגיגיות לכלות שזקוקות לסיוע, לקראת היום המיוחד שלהן.",
  },
];

/** Total brides helped — a single public number, no other details. */
const useBridesTotal = () => {
  const [total, setTotal] = useState(0);
  useEffect(() => {
    supabase.rpc("giving_brides_total").then(({ data }) => setTotal(Number(data) || 0));
  }, []);
  return total;
};

/** Dedicated page for the "הכתר שלך – השמחה שלה" giving project. */
const Giving = () => {
  const brides = useBridesTotal();
  return (
  <div dir="rtl" className="min-h-screen bg-black text-warm-white">
    <ShopHeader />

    <main>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-ivory via-cream to-ivory text-ivory-foreground">
        <div className="pointer-events-none absolute -top-32 -left-32 h-80 w-80 rounded-full bg-gold/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-gold/20 blur-3xl" />
        <div className="relative container max-w-4xl mx-auto px-5 pt-14 pb-28 md:pt-24 md:pb-44 flex flex-col items-center gap-5 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full border border-gold/60 bg-ivory shadow-gold">
            <Crown className="h-8 w-8 text-gold-dark" aria-hidden="true" />
          </span>
          <span className="text-xs tracking-[0.2em] text-ivory-foreground font-shop font-bold">
            מיזם חסד קבוע של באמונה שלמה
          </span>
          {/* The heading holds text only; the emojis are separate decoration around it */}
          <div className="flex items-center justify-center gap-[0.25em] font-shop text-3xl md:text-5xl lg:text-6xl font-extrabold leading-tight text-gold-dark">
            <span aria-hidden="true">👑</span>
            <h1>״הכתר שלך – השמחה שלה״</h1>
            <span aria-hidden="true">🤍</span>
          </div>
          <div className="h-px w-24 bg-gradient-to-r from-transparent via-gold to-transparent" />
          <p className="max-w-2xl font-shop text-lg md:text-2xl leading-relaxed">
            את מתחדשת במטפחת שאת אוהבת, וביחד אנחנו זוכות לשמח עוד כלה.
          </p>
          <p className="max-w-2xl font-shop text-base md:text-xl italic text-gold-dark">
            כי לכל כלה מגיע להרגיש מלכה ביום המיוחד שלה. 🤍
          </p>
          {brides > 0 && (
            <p className="mt-2 inline-flex items-center gap-2 rounded-full border border-gold/60 bg-ivory px-6 py-2.5 font-shop text-base md:text-lg font-bold shadow-gold">
              <Crown className="h-5 w-5 text-gold-dark" aria-hidden="true" />
              עד היום שימחנו {brides === 1 ? "כלה אחת" : `${brides.toLocaleString("he-IL")} כלות`} 🤍
            </p>
          )}
        </div>
        {/* Soft fade from the light opening into the black page below */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 md:h-40 bg-gradient-to-b from-transparent via-black/45 to-black"
        />
      </section>

      <div className="container max-w-5xl mx-auto px-5 py-14 md:py-20 space-y-16 md:space-y-20">
        {/* Story */}
        <section className="max-w-3xl mx-auto text-center space-y-5">
          <p className="text-[11px] tracking-[0.3em] text-gold font-shop font-semibold">למה המיזם נולד</p>
          <h2 className="font-shop text-2xl md:text-4xl font-bold text-gold leading-tight">
            ביום הכי מרגש בחיים, כל כלה ראויה לכתר
          </h2>
          <p className="font-shop-body text-base md:text-lg leading-relaxed text-warm-white/80">
            מטפחת חגיגית היא הרבה יותר מכיסוי ראש — היא הכתר הראשון של כלה, הרגע שבו היא מתחילה פרק חדש באמונה ובשמחה.
            אבל לא כל כלה יכולה להרשות לעצמה מטפחת מיוחדת לימים שאחרי החתונה, לשבע הברכות ולשבת הראשונה.
          </p>
          <p className="font-shop-body text-base md:text-lg leading-relaxed text-warm-white/80">
            לכן הקמנו את ״הכתר שלך – השמחה שלה״: מיזם קבוע שבו כל מטפחת שאת בוחרת לעצמך הופכת גם לשמחה של כלה אחרת.
            כך כל לקוחה שלנו היא שותפה מלאה במצווה — בלי לשלם שקל נוסף.
          </p>
        </section>

        {/* How it works */}
        <section>
          <h2 className="font-shop text-2xl md:text-3xl font-bold text-gold text-center mb-8">איך זה עובד</h2>
          <ol className="grid gap-4 md:grid-cols-3 md:gap-6">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li
                key={title}
                className="relative rounded-2xl border border-gold/40 bg-gradient-to-br from-ivory via-cream to-ivory p-6 text-center text-ivory-foreground shadow-gold"
              >
                <span className="absolute top-4 right-4 font-shop text-sm font-bold text-gold-dark/70">{i + 1}</span>
                <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-gold/50 bg-ivory">
                  <Icon className="h-6 w-6 text-gold-dark" aria-hidden="true" />
                </span>
                <h3 className="font-shop text-lg font-bold mb-2">{title}</h3>
                <p className="font-shop-body text-sm leading-relaxed text-ivory-foreground/80">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Promises */}
        <section className="grid gap-4 md:grid-cols-2 md:gap-6">
          <div className="rounded-2xl border border-gold/30 bg-black/60 p-6 md:p-8 space-y-3">
            <div className="flex items-center gap-2 text-gold">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              <h3 className="font-shop text-xl font-bold">על חשבוננו, תמיד</h3>
            </div>
            <p className="font-shop-body text-sm md:text-base leading-relaxed text-warm-white/80">
              {GIVING_PER_ORDER} ₪ מכל קנייה מוקדשים למיזם בלי קשר למחיר, למבצע או להנחה — והם אינם מתווספים למחיר שלך.
              נספרות רק רכישות ששולמו בפועל; הזמנה שבוטלה או הוחזרה אינה נספרת.
            </p>
          </div>
          <div className="rounded-2xl border border-gold/30 bg-black/60 p-6 md:p-8 space-y-3">
            <div className="flex items-center gap-2 text-gold">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <h3 className="font-shop text-xl font-bold">בכבוד ובצנעה</h3>
            </div>
            <p className="font-shop-body text-sm md:text-base leading-relaxed text-warm-white/80">
              פרטיות הכלות חשובה לנו מאוד. איננו מפרסמות שמות, תמונות או פרטים מזהים של הכלות שמקבלות מטפחת —
              העזרה ניתנת בדיסקרטיות מלאה, כדי שכל כלה תקבל אותה בשמחה ובכבוד.
            </p>
          </div>
        </section>

        {/* CTA */}
        <section className="relative overflow-hidden rounded-3xl border border-gold/50 bg-gradient-to-br from-ivory via-cream to-ivory px-6 py-10 md:py-14 text-center text-ivory-foreground shadow-gold-lg">
          <div className="pointer-events-none absolute inset-3 rounded-[1.25rem] border border-gold/30" />
          <div className="relative flex flex-col items-center gap-4">
            <p className="font-shop text-xl md:text-3xl font-bold leading-snug max-w-2xl">
              כל מטפחת שאת בוחרת — עוד כלה שמרגישה מלכה 🤍
            </p>
            <Link
              to="/shop?cat=all"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-gold px-8 py-3.5 font-shop font-bold text-ivory-foreground shadow-gold ring-1 ring-gold-dark/30 transition-all duration-300 hover:scale-105 hover:shadow-gold-lg"
            >
              לבחירת מטפחת
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>
    </main>

    <ShopFooter />
  </div>
  );
};

export default Giving;
