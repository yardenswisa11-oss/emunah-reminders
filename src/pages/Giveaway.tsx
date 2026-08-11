import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Music2, Share2, Instagram } from "lucide-react";
import logoShop from "@/assets/logo-shop.png";
import heroVideo from "@/assets/hero-video.mp4.asset.json";

const INSTAGRAM_URL = "https://www.instagram.com/b.emuna.shlema.store";
const TIKTOK_URL = "https://www.tiktok.com/@bemunashlema.store";
const TIKTOK_VIDEO_ID = "7670810284415536404";
const TIKTOK_VIDEO_URL = "https://www.tiktok.com/@bemunashlema.store/video/7670810284415536404";
const INSTAGRAM_VIDEO_URL = "https://www.instagram.com/reel/DbsH2bPMYvv/";

const STEPS = [
  { n: "1", t: "לשתף", d: "שתפי את הסרטון שלנו — בטיקטוק או באינסטגרם" },
  { n: "2", t: "להגיב", d: 'כתבי בתגובה לסרטון: "אני"' },
  { n: "3", t: "לתייג חברה", d: "תייגי חברה אחת בתגובות" },
  { n: "4", t: "לעקוב", d: "עקבי אחרינו באותה רשת" },
];

const Giveaway = () => {
  useEffect(() => {
    document.title = "מטפחת מעוצבת במתנה | הגרלת אוגוסט — באמונה שלמה";
    const desc = "הגרלת חודש אוגוסט: מחלקים מטפחת מעוצבת במתנה. ההשתתפות עד 31.8.2026 — משתפות את הסרטון בטיקטוק או באינסטגרם.";
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "description");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", desc);
  }, []);

  const share = (url: string) => {
    // פותח את הסרטון עצמו — משם משתפים ישירות באפליקציה (אינסטגרם / טיקטוק)
    try {
      navigator.clipboard?.writeText(url);
    } catch {
      /* ignore */
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div dir="rtl" className="min-h-[100dvh] bg-black text-warm-white flex flex-col">
      <header className="pt-5 pb-3 flex flex-col items-center gap-1.5">
        <img src={logoShop} alt="באמונה שלמה" className="h-14 md:h-20 w-auto" />
        <p className="font-shop-body text-sm md:text-base tracking-wide text-warm-white">
          מטפחות מעוצבות
        </p>
      </header>

      <main className="flex-1 container max-w-xl md:max-w-4xl mx-auto px-5 pb-24 md:pb-10 text-center">
        <div className="md:grid md:grid-cols-2 md:items-center md:gap-10 md:text-right">
          {/* סרטון ההגרלה */}
          <div className="relative mx-auto w-full max-w-[190px] sm:max-w-[230px] md:max-w-[320px] overflow-hidden rounded-2xl border border-gold/25 bg-black">
            <video
              src={heroVideo.url}
              className="w-full aspect-[9/16] max-h-[42vh] md:max-h-none object-cover"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3 pt-8 pb-3 text-center">
              <span className="font-shop text-base md:text-2xl text-gold drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                קבלי מטפחת במתנה 🎁
              </span>
            </div>
          </div>


          <div className="md:pb-2">
            <span className="inline-block mt-5 md:mt-0 rounded-full border border-gold/40 bg-gold/10 px-4 py-1 font-shop-body text-sm text-gold">
              הגרלת חודש אוגוסט 🎁
            </span>
            <h1 className="font-shop text-2xl md:text-4xl text-cream leading-tight mt-3">
              אנחנו מחלקים מטפחת במתנה
            </h1>
            <p className="font-shop-body text-base md:text-lg text-warm-white/75 mt-2">
              ההשתתפות חינם ולוקחת ממש כמה דקות: משתפות את הסרטון בטיקטוק או באינסטגרם ונכנסות להגרלה על מטפחת מתנה
            </p>
            <p className="font-shop-body text-sm md:text-base text-gold mt-1.5">
              ⏱️ כל התהליך לוקח ממש כמה דקות
            </p>
            <p className="font-shop-body text-sm md:text-base text-cream mt-1.5">
              📅 ההשתתפות פתוחה עד 31.8.2026
            </p>
          </div>
        </div>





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
          <Link to="/terms#giveaway" className="text-gold hover:underline">
            תקנון ההגרלה
          </Link>

          <span className="text-warm-white/40">© {new Date().getFullYear()} באמונה שלמה</span>
        </nav>
      </footer>
    </div>
  );
};

export default Giveaway;
