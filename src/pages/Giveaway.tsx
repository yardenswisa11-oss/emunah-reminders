import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles, Loader2, Check, Instagram, Music2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import modelAsset from "@/assets/giveaway-model.jpg.asset.json";
import logoShop from "@/assets/logo-shop.png";

const INSTAGRAM_URL = "https://www.instagram.com/b.emuna.shlema.store";
const TIKTOK_URL = "https://www.tiktok.com/@b.emuna.shlema";

const monthName = new Intl.DateTimeFormat("he-IL", { month: "long" }).format(new Date());

const Giveaway = () => {
  const [form, setForm] = useState({ name: "", phone: "", email: "", consent: true });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    document.title = "מטפחת מעוצבת במתנה | הגרלה חודשית — באמונה שלמה";
    const desc =
      "חיפשת מטפחת מעוצבת? רגע לפני שאת קונה — הצטרפי להגרלה החודשית של באמונה שלמה וזכי במטפחת יוקרתית במתנה.";
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "description");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", desc);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    const phone = form.phone.trim();
    const email = form.email.trim();

    if (name.length < 2) return toast.error("נא להזין שם מלא");
    if (!/^[0-9+\-\s()]{9,15}$/.test(phone)) return toast.error("נא להזין מספר טלפון תקין");
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast.error("נא להזין כתובת מייל תקינה");

    setLoading(true);
    try {
      const { error } = await supabase.from("giveaway_entries").insert({
        name: name.slice(0, 100),
        phone: phone.slice(0, 20),
        email: email.slice(0, 255),
        consent: form.consent,
        source: "landing",
      });
      if (error) throw error;
      setDone(true);
      toast.success("נרשמת להגרלה בהצלחה 💛");
    } catch (err) {
      console.error(err);
      toast.error("ההרשמה נכשלה, נסי שוב");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full h-11 rounded-xl border border-gold/30 bg-black/50 px-4 text-sm text-warm-white placeholder:text-warm-white/35 font-shop-body focus:outline-none focus:border-gold transition-colors";

  return (
    <div dir="rtl" className="min-h-[100dvh] bg-black text-warm-white flex flex-col overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(var(--gold)/0.14),transparent_65%)]" />

      <main className="relative flex-1 container max-w-6xl mx-auto px-4 py-4 md:py-6 flex items-center">
        <div className="grid md:grid-cols-2 gap-5 md:gap-10 items-center w-full">
          {/* Image */}
          <div className="relative mx-auto w-40 sm:w-52 md:w-full md:max-w-md">
            <div className="absolute -inset-2 rounded-[2rem] bg-gradient-to-br from-gold/25 via-transparent to-gold/10 blur-xl" />
            <div className="relative rounded-[1.5rem] overflow-hidden border border-gold/25">
              <img
                src={modelAsset.url}
                alt="מטפחת מעוצבת יוקרתית בגוון ורוד עדין עם שזירת זהב"
                fetchPriority="high"
                className="w-full h-auto object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
            </div>
          </div>

          {/* Content + form */}
          <div className="text-center md:text-right">
            <img src={logoShop} alt="באמונה שלמה" className="h-10 md:h-14 w-auto mx-auto md:mx-0 mb-3" />

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-gold/40 bg-gold/10 text-gold text-[10px] tracking-[0.25em] mb-3">
              <Sparkles className="h-3 w-3" /> הגרלת {monthName}
            </div>

            <h1 className="font-shop text-2xl md:text-4xl leading-tight text-cream mb-1.5">
              חיפשת מטפחת מעוצבת?
            </h1>
            <p className="font-shop text-base md:text-xl text-gold mb-2">
              רגע לפני שאת קונה... אולי תזכי במתנה 🎁
            </p>
            <p className="font-shop-body text-xs md:text-sm text-warm-white/65 mb-4 leading-relaxed">
              בכל חודש אנחנו מגרילות מטפחת מעוצבת מבית "באמונה שלמה". ההשתתפות ללא עלות.
            </p>

            {!done && (
              <div className="mb-4 rounded-2xl border border-gold/25 bg-white/[0.03] p-4 text-right max-w-md mx-auto md:mx-0">
                <h2 className="font-shop text-sm md:text-base text-gold mb-2.5">איך משתתפים?</h2>
                <ol className="space-y-2.5 font-shop-body text-[11px] md:text-xs text-warm-white/70 leading-relaxed">
                  <li>
                    <span className="text-gold">שלב 1:</span> 💛 עקבי אחרי "באמונה שלמה" באינסטגרם ובטיקטוק כדי לראות את
                    ההכרזה על הזוכה, טיפים והצצות לקולקציה.
                    <div className="mt-2 flex flex-wrap gap-2">
                      <a
                        href={INSTAGRAM_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-gold/40 text-gold hover:bg-gold/10 transition-colors font-shop text-[11px]"
                      >
                        <Instagram className="h-3.5 w-3.5" /> מעבר לאינסטגרם
                      </a>
                      <a
                        href={TIKTOK_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-gold/40 text-gold hover:bg-gold/10 transition-colors font-shop text-[11px]"
                      >
                        <Music2 className="h-3.5 w-3.5" /> מעבר לטיקטוק
                      </a>
                    </div>
                  </li>
                  <li>
                    <span className="text-gold">שלב 2:</span> מלאי את הפרטים שלך.
                  </li>
                  <li>
                    <span className="text-gold">שלב 3:</span> המתיני להכרזת הזוכה בסוף החודש.
                  </li>
                </ol>
              </div>
            )}


            {done ? (
              <div className="rounded-2xl border border-gold/30 bg-white/[0.04] p-6">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-gold/50 bg-gold/10">
                  <Check className="h-6 w-6 text-gold" />
                </div>
                <h2 className="font-shop text-xl text-gold mb-1">את בפנים 💛</h2>
                <p className="font-shop-body text-sm text-warm-white/70">
                  נרשמת להגרלת {monthName}. עקבי אחרינו כדי לראות את הכרזת הזוכה.
                </p>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-2 h-10 px-6 rounded-full border border-gold/40 text-gold hover:bg-gold/10 transition-colors font-shop text-sm"
                >
                  <Instagram className="h-4 w-4" /> לעקוב באינסטגרם
                </a>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-2.5 max-w-md mx-auto md:mx-0">
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    className={inputClass}
                    placeholder="שם מלא"
                    value={form.name}
                    maxLength={100}
                    required
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                  <input
                    className={inputClass}
                    type="tel"
                    inputMode="tel"
                    placeholder="טלפון"
                    value={form.phone}
                    maxLength={20}
                    required
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <input
                  className={inputClass}
                  type="email"
                  placeholder="אימייל"
                  value={form.email}
                  maxLength={255}
                  required
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
                <label className="flex items-start gap-2 text-right cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.consent}
                    onChange={(e) => setForm({ ...form, consent: e.target.checked })}
                    className="mt-0.5 h-3.5 w-3.5 accent-[hsl(var(--gold))]"
                  />
                  <span className="font-shop-body text-[10px] text-warm-white/55 leading-snug">
                    אני מאשרת קבלת עדכונים על הגרלות וקולקציות חדשות.
                  </span>
                </label>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-full bg-gradient-gold text-black font-shop font-bold shadow-gold hover:shadow-gold-lg transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "🎁 אני רוצה לזכות במטפחת"}
                </button>
                <ul className="space-y-1 text-right font-shop-body text-[11px] text-warm-white/60">
                  <li>✔ ההשתתפות ללא עלות</li>
                  <li>✔ זוכה חדשה בכל חודש</li>
                  <li>✔ ההכרזה על הזוכה באינסטגרם ובמייל</li>
                </ul>

              </form>
            )}
          </div>
        </div>
      </main>

      <section className="relative px-4 pb-3">
        <div className="mx-auto max-w-2xl rounded-2xl border border-gold/25 bg-gold/[0.06] px-4 py-3 text-center">
          <p className="font-shop text-sm text-gold">החנות המלאה תיפתח בדצמבר ✨</p>
          <p className="font-shop-body text-[11px] text-warm-white/60 mt-1">
            עד אז תוכלי להשתתף בהגרלות ולעקוב אחרינו להצצות לקולקציה.
          </p>
        </div>
      </section>



      <footer className="relative border-t border-gold/15 py-2.5 px-4">
        <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-shop-body">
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
