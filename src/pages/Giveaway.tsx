import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Music2, Share2, Instagram } from "lucide-react";
import modelImg from "@/assets/giveaway-model-clean.jpg";
import logoShop from "@/assets/logo-shop.png";

const INSTAGRAM_URL = "https://www.instagram.com/b.emuna.shlema.store";
const TIKTOK_URL = "https://www.tiktok.com/@b.emuna.shlema";
const TIKTOK_VIDEO_URL = "https://vt.tiktok.com/ZS4Q1Ak1k/";
const INSTAGRAM_VIDEO_URL = "https://www.instagram.com/reel/DbsH2bPMYvv/";

const STEPS = [
  { n: "1", t: "לשתף", d: "שתפי את הסרטון שלנו — בטיקטוק או באינסטגרם" },
  { n: "2", t: "להגיב", d: 'כתבי בתגובה לסרטון: "אני"' },
  { n: "3", t: "לתייג חברה", d: "תייגי חברה אחת בתגובות" },
  { n: "4", t: "לעקוב", d: "עקבי אחרינו באותה רשת" },
];

const Giveaway = () => {
  useEffect(() => {
    document.title = "מטפחת מעוצבת במתנה | הגרלה חודשית — באמונה שלמה";
    const desc = "כל חודש מגרילות מטפחת מעוצבת. משתפות את הסרטון בטיקטוק — ונכנסות להגרלה.";
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "description");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", desc);
  }, []);

  const share = async (url: string) => {
    const data = {
      title: "הגרלת מטפחת מעוצבת — באמונה שלמה",
      text: "כל חודש מגרילות מטפחת מעוצבת במתנה 🎁 השתתפי גם את!",
      url,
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
      <header className="pt-5 pb-3 flex justify-center">
        <img src={logoShop} alt="באמונה שלמה" className="h-14 md:h-20 w-auto" />
      </header>

      <div className="relative w-full">
        <img
          src={modelImg}
          alt="מטפחת מעוצבת יוקרתית בגוון ורוד עדין"
          fetchPriority="high"
          className="w-full h-auto max-h-[55vh] object-contain mx-auto"
        />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black to-transparent" />
      </div>

      <main className="flex-1 container max-w-xl mx-auto px-5 pb-24 md:pb-10 -mt-6 text-center">
        <h1 className="font-shop text-2xl md:text-4xl text-cream leading-tight">
          מטפחת מעוצבת במתנה — כל חודש
        </h1>
        <p className="font-shop-body text-base md:text-lg text-warm-white/75 mt-2">
          ההשתתפות חינם — בטיקטוק או באינסטגרם 🎁
        </p>

        <ol className="mt-6 space-y-2 text-right">
          {STEPS.map((s) => (
            <li
              key={s.n}
              className="flex items-center gap-3 rounded-2xl border border-gold/20 bg-white/[0.03] px-4 py-3"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-gold text-black font-shop font-bold">
                {s.n}
              </span>
              <span>
                <span className="font-shop text-base text-gold">{s.t}</span>
                <span className="font-shop-body text-sm text-warm-white/70"> — {s.d}</span>
              </span>
            </li>
          ))}
        </ol>

        <p className="mt-6 font-shop text-base text-cream">בחרי איפה נוח לך להשתתף:</p>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-gold/25 bg-white/[0.03] p-4 space-y-2">
            <a
              href={TIKTOK_VIDEO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-12 rounded-full bg-gradient-gold text-black font-shop font-bold shadow-gold hover:scale-[1.02] transition-transform flex items-center justify-center gap-2"
            >
              <Music2 className="h-5 w-5" /> הסרטון בטיקטוק
            </a>
            <button
              onClick={() => share(TIKTOK_VIDEO_URL)}
              className="w-full h-12 rounded-full border border-gold/40 text-gold hover:bg-gold/10 transition-colors font-shop font-bold flex items-center justify-center gap-2"
            >
              <Share2 className="h-4 w-4" /> לשתף בטיקטוק
            </button>
          </div>

          <div className="rounded-2xl border border-gold/25 bg-white/[0.03] p-4 space-y-2">
            <a
              href={INSTAGRAM_VIDEO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-12 rounded-full bg-gradient-gold text-black font-shop font-bold shadow-gold hover:scale-[1.02] transition-transform flex items-center justify-center gap-2"
            >
              <Instagram className="h-5 w-5" /> הסרטון באינסטגרם
            </a>
            <button
              onClick={() => share(INSTAGRAM_VIDEO_URL)}
              className="w-full h-12 rounded-full border border-gold/40 text-gold hover:bg-gold/10 transition-colors font-shop font-bold flex items-center justify-center gap-2"
            >
              <Share2 className="h-4 w-4" /> לשתף באינסטגרם
            </button>
          </div>
        </div>
      </main>

      {/* Sticky mobile CTA */}
      <div className="fixed bottom-0 inset-x-0 z-40 md:hidden border-t border-gold/20 bg-black/85 backdrop-blur px-4 py-3 grid grid-cols-2 gap-2">
        <button
          onClick={() => share(TIKTOK_VIDEO_URL)}
          className="py-3 rounded-full bg-gradient-gold text-black font-shop font-bold text-sm shadow-gold flex items-center justify-center gap-1.5"
        >
          <Music2 className="h-4 w-4" /> טיקטוק
        </button>
        <button
          onClick={() => share(INSTAGRAM_VIDEO_URL)}
          className="py-3 rounded-full bg-gradient-gold text-black font-shop font-bold text-sm shadow-gold flex items-center justify-center gap-1.5"
        >
          <Instagram className="h-4 w-4" /> אינסטגרם
        </button>
      </div>

      <footer className="border-t border-gold/15 py-2.5 px-4 pb-20 md:pb-2.5">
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
          <span className="text-warm-white/40">© {new Date().getFullYear()} באמונה שלמה</span>
        </nav>
      </footer>
    </div>
  );
};

export default Giveaway;
