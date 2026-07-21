import { Link } from "react-router-dom";
import { Crown, Heart, Sparkles, ShieldCheck, Truck, Award, Wand2 } from "lucide-react";
import ShopHeader from "@/components/shop/ShopHeader";
import ShopFooter from "@/components/shop/ShopFooter";
import { useEffect } from "react";

const About = () => {
  useEffect(() => {
    document.title = "אודות | באמונה שלמה - מטפחות מעוצבות";
    const meta = document.querySelector('meta[name="description"]');
    const content =
      "סיפור המותג באמונה שלמה - מטפחות וכיסויי ראש מעוצבים בעבודת יד, באיכות פרימיום ובאהבה לאישה היהודייה.";
    if (meta) meta.setAttribute("content", content);
    else {
      const m = document.createElement("meta");
      m.name = "description";
      m.content = content;
      document.head.appendChild(m);
    }
  }, []);

  return (
    <div className="min-h-screen bg-background font-shop-body">
      <ShopHeader />

      {/* Hero */}
      <section dir="rtl" className="relative overflow-hidden border-b border-gold/20 bg-black">
        <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-gold/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-gold/10 blur-3xl" />
        <div className="relative max-w-4xl mx-auto px-4 py-20 md:py-28 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-black/50 px-4 py-1.5 mb-6 backdrop-blur">
            <Crown className="h-3.5 w-3.5 text-gold" />
            <span className="text-[11px] tracking-[0.25em] uppercase text-gold font-shop font-semibold">
              סיפור המותג
            </span>
          </div>
          <h1 className="font-shop text-4xl md:text-6xl font-bold text-warm-white leading-tight">
            כי המטפחת שלך
            <br />
            <span className="bg-gradient-to-l from-gold-dark via-gold to-gold-dark bg-clip-text text-transparent">
              היא הכתר שלך
            </span>
          </h1>
          <p className="mt-6 text-warm-white/80 text-base md:text-lg leading-relaxed max-w-2xl mx-auto">
            באמונה שלמה נולד מתוך אהבה עמוקה לאישה היהודייה - ומתוך אמונה שכל אחת ראויה להרגיש מלכה.
          </p>
        </div>
      </section>

      {/* Story */}
      <section dir="rtl" className="py-16 md:py-24 px-4">
        <div className="max-w-3xl mx-auto space-y-8 text-right">
          <div className="space-y-4">
            <p className="text-[11px] uppercase tracking-[0.3em] text-gold font-shop font-semibold">
              איך הכל התחיל
            </p>
            <h2 className="font-shop text-3xl md:text-4xl font-bold text-warm-white">
              מטפחת אחת. אישה אחת. שליחות אחת.
            </h2>
          </div>
          <div className="space-y-5 text-warm-white/85 text-base md:text-lg leading-relaxed">
            <p>
              באמונה שלמה הוקם מתוך הרצון לאפשר לכל אישה יהודייה להרגיש מחוברת, מכובדת ויפה - דרך מטפחת
              שמספרת סיפור. כל מטפחת נבחרת בקפידה: הבד, הצבע, התפר, המשקל - הכל נעשה במחשבה תחילה.
            </p>
            <p>
              אנחנו מאמינות שצניעות ויופי אינם מנוגדים - הם משלימים זה את זה. כל פרט במטפחות שלנו תוכנן
              כדי להעצים אותך, להאיר את פנייך, ולהזכיר לך מי את באמת.
            </p>
            <p>
              מעבר לבד ולתפר - אנחנו מציעות חוויה. מהרגע שאת מגלה את הקולקציה, דרך החבילה שמגיעה אלייך
              עטופה באהבה, ועד לרגע שאת קושרת את המטפחת ומרגישה את הכתר שלך.
            </p>
          </div>
        </div>
      </section>

      {/* Virtual Try-On */}
      <section dir="rtl" className="border-y border-gold/20 bg-gradient-to-l from-black via-[#1a1208] to-black py-16 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-black/60 px-4 py-1.5 mb-5">
            <Wand2 className="h-4 w-4 text-gold" />
            <span className="text-[11px] tracking-[0.25em] uppercase text-gold font-shop font-semibold">
              חדשנות · ראשונים בישראל
            </span>
          </div>
          <h2 className="font-shop text-3xl md:text-4xl font-bold text-warm-white mb-4">
            מדידה וירטואלית AI — הרעיון שלנו
          </h2>
          <p className="text-warm-white/85 text-base md:text-lg leading-relaxed max-w-2xl mx-auto mb-4">
            הבנו שקניית מטפחת אונליין היא הימור — קשה לדעת איך צבע, גוון וסוג הקשירה יראו עלייך באמת.
            לכן פיתחנו את המדידה הוירטואלית: את מצלמת את עצמך, בוחרת מטפחת מהחנות — ותוך שניות מקבלת
            תצוגה מדויקת של איך המטפחת נראית עלייך, לפני הרכישה.
          </p>
          <p className="text-warm-white/70 text-sm md:text-base leading-relaxed max-w-2xl mx-auto mb-6">
            טכנולוגיית AI מתקדמת, בלעדית לבאמונה שלמה — כי מגיע לך לבחור בביטחון מלא.
          </p>
          <button
            onClick={() => window.dispatchEvent(new CustomEvent("open-virtual-tryon"))}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-gold px-6 py-3 text-sm font-shop font-bold text-black shadow-gold hover:shadow-gold-lg transition-all"
          >
            <Sparkles className="h-4 w-4" />
            נסי עכשיו — חינם
          </button>
        </div>
      </section>


      {/* Values */}
      <section dir="rtl" className="border-y border-gold/20 bg-black/40 py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-[11px] uppercase tracking-[0.3em] text-gold font-shop font-semibold mb-3">
              הערכים שלנו
            </p>
            <h2 className="font-shop text-3xl md:text-4xl font-bold text-warm-white">
              מה שמנחה אותנו בכל יום
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: Award,
                title: "איכות פרימיום",
                text: "בדים נבחרים, תפירה מדויקת ועיטורים בעבודת יד. כל פריט עובר בקרת איכות לפני שהוא יוצא אלייך.",
              },
              {
                icon: Heart,
                title: "אהבה לפרטים",
                text: "כל מטפחת נארזת בקפידה. כל הזמנה היא חגיגה קטנה - גם בשבילך וגם בשבילנו.",
              },
              {
                icon: Sparkles,
                title: "צניעות עם סטייל",
                text: "אנחנו מאמינות שאפשר להיות צנועה ומלכותית בו זמנית. כל קולקציה מוכיחה את זה מחדש.",
              },
            ].map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="rounded-2xl border border-gold/30 bg-black/60 p-6 text-right"
              >
                <div className="h-12 w-12 rounded-full bg-gradient-gold flex items-center justify-center mb-4">
                  <Icon className="h-6 w-6 text-black" />
                </div>
                <h3 className="font-shop text-xl font-bold text-gold mb-2">{title}</h3>
                <p className="text-warm-white/80 leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Promises */}
      <section dir="rtl" className="py-16 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="font-shop text-3xl md:text-4xl font-bold text-warm-white">
              ההבטחה שלנו אלייך
            </h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { icon: Truck, label: "📦 משלוח חינם מעל 350 ₪" },
              { icon: ShieldCheck, label: "תשלום מאובטח" },
              { icon: Award, label: "איכות מובטחת" },
            ].map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="rounded-2xl border border-gold/25 bg-black/40 p-5 text-center"
              >
                <Icon className="h-7 w-7 text-gold mx-auto mb-2" />
                <p className="text-sm text-warm-white/85">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section dir="rtl" className="px-4 pb-20">
        <div className="max-w-4xl mx-auto rounded-3xl border border-gold/30 bg-gradient-to-l from-black via-black/95 to-gold/10 p-10 md:p-14 text-center relative overflow-hidden">
          <div className="absolute -top-20 -left-20 h-64 w-64 rounded-full bg-gold/10 blur-3xl" />
          <div className="relative space-y-5">
            <h2 className="font-shop text-3xl md:text-4xl font-bold text-warm-white">
              מוכנה למצוא את הכתר שלך?
            </h2>
            <p className="text-warm-white/80 max-w-xl mx-auto">
              גלי את הקולקציה החדשה - מטפחות פרימיום שמחכות בדיוק לך.
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-gold px-8 py-3 text-sm font-shop font-bold text-black shadow-gold hover:shadow-gold-lg transition-all"
            >
              <Sparkles className="h-4 w-4" />
              גלי את הקולקציה
            </Link>
          </div>
        </div>
      </section>

      <ShopFooter />
    </div>
  );
};

export default About;
