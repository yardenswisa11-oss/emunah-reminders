import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Sparkles, Instagram, Music2, Share2, Clock, Users, Check } from "lucide-react";
import modelImg from "@/assets/giveaway-model-clean.jpg";
import logoShop from "@/assets/logo-shop.png";

const INSTAGRAM_URL = "https://www.instagram.com/b.emuna.shlema.store";
const TIKTOK_URL = "https://www.tiktok.com/@b.emuna.shlema";
// TODO: להחליף בקישור לסרטון ההגרלה בטיקטוק
const TIKTOK_VIDEO_URL = TIKTOK_URL;

const monthName = new Intl.DateTimeFormat("he-IL", { month: "long" }).format(new Date());

const now = new Date();
const daysLeft = Math.max(
  1,
  Math.ceil((new Date(now.getFullYear(), now.getMonth() + 1, 0).getTime() - now.getTime()) / 86400000)
);

const Giveaway = () => {
  useEffect(() => {
    document.title = "מטפחת מעוצבת במתנה | הגרלה חודשית — באמונה שלמה";
    const desc =
      "כל חודש מגרילות מטפחת מעוצבת. משתפות את הסרטון בטיקטוק, עוקבות — ונכנסות להגרלה.";
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "description");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", desc);
  }, []);

  const share = async () => {
    const data = {
      title: "הגרלת מטפחת מעוצבת — באמונה שלמה",
      text: "כל חודש מגרילות מטפחת מעוצבת במתנה 🎁 השתתפי גם את!",
      url: TIKTOK_VIDEO_URL,
    };
    if (navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch {
        /* בוטל */
      }
    }
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`${data.text} ${data.url}`)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div dir="rtl" className="min-h-[100dvh] bg-black text-warm-white flex flex-col">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(var(--gold)/0.14),transparent_65%)]" />

      <header className="relative pt-5 pb-3 flex justify-center">
        <img src={logoShop} alt="באמונה שלמה" className="h-14 md:h-20 w-auto" />
      </header>

      {/* Hero image */}
      <div className="relative w-full bg-black">
        <img
          src={modelImg}
          alt="מטפחת מעוצבת יוקרתית בגוון ורוד עדין עם שזירת זהב"
          fetchPriority="high"
          className="w-full h-auto max-h-[62vh] object-contain mx-auto"
        />
        <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black via-black/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-3 flex flex-col items-center gap-2 px-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-gold/40 bg-black/70 backdrop-blur text-gold text-xs md:text-sm tracking-[0.2em]">
            <Sparkles className="h-4 w-4" /> הגרלת {monthName}
          </div>
          <div className="max-w-md w-full rounded-2xl border border-gold/30 bg-black/70 backdrop-blur px-4 py-3 text-center">
            <p className="font-shop text-lg md:text-2xl text-cream leading-snug">
              מטפחת מעוצבת אחת — במתנה. כל חודש.
            </p>
            <p className="font-shop-body text-sm md:text-base text-warm-white/85 mt-1">
              ההשתתפות חינם — פשוט משתפות 💛
            </p>
          </div>
        </div>
      </div>

      <main className="relative flex-1 container max-w-3xl mx-auto px-5 pb-28 md:pb-10 -mt-2">
        <div className="text-center">
          <h1 className="font-shop text-[28px] leading-tight md:text-5xl text-cream mt-4 mb-2">
            רוצה לזכות במטפחת מעוצבת?
          </h1>
          <p className="font-shop text-lg md:text-2xl text-gold mb-3">
            שתפי את הסרטון שלנו בטיקטוק — וזהו 🎁
          </p>

          <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-white/[0.04] px-4 py-1.5 font-shop-body text-sm text-warm-white/80">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold/70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-gold" />
              </span>
              ההגרלה פתוחה עכשיו
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-white/[0.04] px-4 py-1.5 font-shop-body text-sm text-warm-white/80">
              <Clock className="h-4 w-4 text-gold" /> נותרו {daysLeft} ימים
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-white/[0.04] px-4 py-1.5 font-shop-body text-sm text-warm-white/80">
              <Users className="h-4 w-4 text-gold" /> זוכה חדשה בכל חודש
            </span>
          </div>

          {/* Main CTA */}
          <div className="max-w-xl mx-auto rounded-2xl border border-gold/25 bg-white/[0.03] p-5 md:p-6 space-y-3">
            <p className="font-shop text-lg md:text-xl text-cream">
              ככה משתתפות — 3 צעדים קטנים
            </p>
            <a
              href={TIKTOK_VIDEO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-14 rounded-full bg-gradient-gold text-black font-shop font-bold text-lg shadow-gold hover:shadow-gold-lg hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
            >
              <Music2 className="h-5 w-5" /> לצפייה בסרטון בטיקטוק
            </a>
            <button
              onClick={share}
              className="w-full h-14 rounded-full border border-gold/40 text-gold hover:bg-gold/10 transition-colors font-shop font-bold text-lg flex items-center justify-center gap-2"
            >
              <Share2 className="h-5 w-5" /> 🎁 לשתף ולהשתתף בהגרלה
            </button>
            <div className="flex flex-wrap gap-2 justify-center pt-1">
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-11 px-5 rounded-full border border-gold/40 text-gold hover:bg-gold/10 transition-colors font-shop text-base"
              >
                <Instagram className="h-4 w-4" /> לעקוב באינסטגרם
              </a>
              <a
                href={TIKTOK_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-11 px-5 rounded-full border border-gold/40 text-gold hover:bg-gold/10 transition-colors font-shop text-base"
              >
                <Music2 className="h-4 w-4" /> לעקוב בטיקטוק
              </a>
            </div>
          </div>

          {/* Steps */}
          <div className="mt-8 grid gap-3 sm:grid-cols-3 text-right">
            {[
              { n: "1", t: "צופה בסרטון", d: "פתחי את הסרטון שלנו בטיקטוק." },
              { n: "2", t: "משתפת", d: "שתפי את הסרטון — זו ההשתתפות בהגרלה." },
              { n: "3", t: "עוקבת", d: "עקבי באינסטגרם ובטיקטוק — שם מוכרזת הזוכה." },
            ].map((s) => (
              <div key={s.n} className="rounded-2xl border border-gold/20 bg-white/[0.03] p-4">
                <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-gold text-black font-shop font-bold">
                  {s.n}
                </div>
                <p className="font-shop text-base text-gold mb-0.5">{s.t}</p>
                <p className="font-shop-body text-sm text-warm-white/70 leading-snug">{s.d}</p>
              </div>
            ))}
          </div>

          <ul className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 font-shop-body text-sm text-warm-white/70">
            <li className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-gold" /> ההשתתפות ללא עלות</li>
            <li className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-gold" /> ללא טפסים ופרטים</li>
            <li className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-gold" /> זוכה חדשה בכל חודש</li>
          </ul>
        </div>
      </main>

      <section className="relative px-4 pb-3">
        <div className="mx-auto max-w-2xl rounded-2xl border border-gold/25 bg-gold/[0.06] px-4 py-3 text-center">
          <p className="font-shop text-lg text-gold">החנות המלאה תיפתח בדצמבר ✨</p>
          <p className="font-shop-body text-sm text-warm-white/70 mt-1">
            עד אז תוכלי להשתתף בהגרלות ולעקוב אחרינו להצצות לקולקציה.
          </p>
        </div>
      </section>

      {/* Sticky mobile CTA */}
      <div className="fixed bottom-0 inset-x-0 z-40 md:hidden border-t border-gold/20 bg-black/85 backdrop-blur px-4 py-3">
        <button
          onClick={share}
          className="w-full py-3 rounded-full bg-gradient-gold text-black font-shop font-bold text-base shadow-gold flex items-center justify-center gap-2"
        >
          <Share2 className="h-4 w-4" /> לשתף ולהשתתף בהגרלה
        </button>
      </div>

      <footer className="relative border-t border-gold/15 py-2.5 px-4 pb-20 md:pb-2.5">
        <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm font-shop-body">
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">
            אינסטגרם
          </a>
          <a href={TIKTOK_URL} target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">
            טיקטוק
          </a>
          <Link to="/terms" className="text-gold hover:underline">
            תקנון ההגרלה
          </Link>
          <Link to="/privacy" className="text-gold hover:underline">
            מדיניות פרטיות
          </Link>
          <span className="text-warm-white/40">© {new Date().getFullYear()} באמונה שלמה</span>
        </nav>
      </footer>
    </div>
  );
};

export default Giveaway;
