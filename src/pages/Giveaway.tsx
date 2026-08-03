import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles, Loader2, Check, Instagram, Music2, Gift, ShieldCheck, Clock, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import modelImg from "@/assets/giveaway-model-clean.jpg";
import logoShop from "@/assets/logo-shop.png";

const INSTAGRAM_URL = "https://www.instagram.com/b.emuna.shlema.store";
const TIKTOK_URL = "https://www.tiktok.com/@b.emuna.shlema";

const monthName = new Intl.DateTimeFormat("he-IL", { month: "long" }).format(new Date());

const now = new Date();
const daysLeft = Math.max(
  1,
  Math.ceil((new Date(now.getFullYear(), now.getMonth() + 1, 0).getTime() - now.getTime()) / 86400000)
);

const Giveaway = () => {
  const [form, setForm] = useState({ name: "", phone: "", email: "", consent: true });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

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

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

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
      setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 100);
    } catch (err) {
      console.error(err);
      toast.error("ההרשמה נכשלה, נסי שוב");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full h-14 rounded-xl border border-gold/30 bg-black/50 px-4 text-base text-warm-white placeholder:text-warm-white/40 font-shop-body focus:outline-none focus:border-gold focus:ring-2 focus:ring-gold/25 transition-all";

  return (
    <div dir="rtl" className="min-h-[100dvh] bg-black text-warm-white flex flex-col">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(var(--gold)/0.14),transparent_65%)]" />

      {/* Logo */}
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
              ההשתתפות חינם ולוקחת 20 שניות ✨
            </p>
          </div>
        </div>
      </div>


      <main className="relative flex-1 container max-w-3xl mx-auto px-5 pb-28 md:pb-10 -mt-2">
        <div className="text-center">
          <h1 className="font-shop text-[28px] leading-tight md:text-5xl text-cream mt-4 mb-2">
            מטפחת מעוצבת אחת — במתנה. כל חודש.
          </h1>
          <p className="font-shop text-lg md:text-2xl text-gold mb-3">
            רגע לפני שאת קונה... אולי תזכי 🎁
          </p>
          <p className="font-shop-body text-base md:text-lg text-warm-white/75 mb-5 leading-relaxed max-w-xl mx-auto">
            ההשתתפות ללא עלות ולוקחת 20 שניות. משאירה פרטים — ונכנסת אוטומטית להגרלה של החודש.
          </p>

          {!done && (
            <div className="mb-5 flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-white/[0.04] px-4 py-1.5 font-shop-body text-sm text-warm-white/80">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold/70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-gold" />
                </span>
                ההרשמה פתוחה עכשיו
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-white/[0.04] px-4 py-1.5 font-shop-body text-sm text-warm-white/80">
                <Clock className="h-4 w-4 text-gold" /> נותרו {daysLeft} ימים
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-white/[0.04] px-4 py-1.5 font-shop-body text-sm text-warm-white/80">
                <Users className="h-4 w-4 text-gold" /> זוכה חדשה בכל חודש
              </span>
            </div>
          )}

          <div ref={formRef} className="scroll-mt-24">
          {done ? (
            <div className="rounded-2xl border border-gold/30 bg-white/[0.04] p-6 max-w-xl mx-auto animate-fade-in">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-gold/50 bg-gold/10">
                <Check className="h-6 w-6 text-gold" />
              </div>
              <h2 className="font-shop text-2xl md:text-3xl text-gold mb-1">את בפנים 💛</h2>
              <p className="font-shop-body text-base md:text-lg text-warm-white/75">
                נרשמת להגרלת {monthName}. נשאר רק שלב אחרון:
              </p>
              <div className="mt-4 rounded-xl border border-gold/25 bg-black/40 p-4 text-right">
                <p className="font-shop text-lg text-gold mb-1">שלב אחרון — עקבי אחרינו 💛</p>
                <p className="font-shop-body text-sm md:text-base text-warm-white/75 leading-relaxed">
                  ההכרזה על הזוכה מתפרסמת באינסטגרם ובטיקטוק. עקבי כדי לא לפספס.
                </p>
                <div className="mt-3 flex flex-wrap gap-2 justify-center">
                  <a
                    href={INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-gradient-gold text-black font-shop text-base shadow-gold"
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
            </div>
          ) : (
            <form
              onSubmit={submit}
              className="space-y-3 max-w-xl mx-auto rounded-2xl border border-gold/25 bg-white/[0.03] p-4 md:p-6"
            >
              <p className="font-shop text-lg md:text-xl text-cream text-center mb-1">
                מלאי פרטים והשתתפי בהגרלה
              </p>
              <div className="grid grid-cols-2 gap-3">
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
                  className="mt-1 h-4 w-4 accent-[hsl(var(--gold))]"
                />
                <span className="font-shop-body text-sm text-warm-white/65 leading-snug">
                  אני מאשרת קבלת עדכונים על הגרלות וקולקציות חדשות.
                </span>
              </label>
              <button
                type="submit"
                disabled={loading}
                className="w-full h-14 rounded-full bg-gradient-gold text-black font-shop font-bold text-lg shadow-gold hover:shadow-gold-lg hover:scale-[1.02] active:scale-[0.99] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "🎁 אני רוצה לזכות במטפחת"}
              </button>
              <p className="flex items-center justify-center gap-1.5 font-shop-body text-xs text-warm-white/55">
                <ShieldCheck className="h-3.5 w-3.5 text-gold" /> הפרטים נשמרים בבטחה. ללא ספאם, אפשר להסיר בכל רגע.
              </p>
            </form>
          )}
          </div>

          {/* How it works */}
          {!done && (
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-right">
              {[
                { n: "1", t: "משאירה פרטים", d: "טופס קצר של 20 שניות — ללא עלות." },
                { n: "2", t: "עוקבת ברשתות", d: "עקבי באינסטגרם ובטיקטוק — ההכרזה על הזוכה מתפרסמת שם.", social: true },
                { n: "3", t: "נכנסת להגרלה", d: `ההגרלה נערכת בסוף ${monthName}.` },
                { n: "4", t: "מקבלת מטפחת", d: "הזוכה מקבלת מטפחת מעוצבת עד הבית." },
              ].map((s) => (
                <div key={s.n} className="rounded-2xl border border-gold/20 bg-white/[0.03] p-4">
                  <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-gold text-black font-shop font-bold">
                    {s.n}
                  </div>
                  <p className="font-shop text-base text-gold mb-0.5">{s.t}</p>
                  <p className="font-shop-body text-sm text-warm-white/70 leading-snug">{s.d}</p>
                  {s.social && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a
                        href={INSTAGRAM_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-gold/40 text-gold hover:bg-gold/10 transition-colors font-shop-body text-sm"
                      >
                        <Instagram className="h-4 w-4" /> אינסטגרם
                      </a>
                      <a
                        href={TIKTOK_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-gold/40 text-gold hover:bg-gold/10 transition-colors font-shop-body text-sm"
                      >
                        <Music2 className="h-4 w-4" /> טיקטוק
                      </a>
                    </div>
                  )}
                </div>
              ))}

            </div>
          )}

          <ul className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 font-shop-body text-sm text-warm-white/70">
            <li className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-gold" /> ההשתתפות ללא עלות</li>
            <li className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-gold" /> זוכה חדשה בכל חודש</li>
            <li className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-gold" /> ההכרזה באינסטגרם ובמייל</li>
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
      {!done && (
        <div className="fixed bottom-0 inset-x-0 z-40 md:hidden border-t border-gold/20 bg-black/85 backdrop-blur px-4 py-3">
          <button
            onClick={scrollToForm}
            className="w-full h-13 py-3 rounded-full bg-gradient-gold text-black font-shop font-bold text-base shadow-gold flex items-center justify-center gap-2"
          >
            <Gift className="h-4 w-4" /> אני רוצה להשתתף בהגרלה
          </button>
        </div>
      )}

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
