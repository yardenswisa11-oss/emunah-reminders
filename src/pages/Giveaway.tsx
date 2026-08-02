import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles, Loader2, Check, Instagram, Music2, Gift } from "lucide-react";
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
    "w-full h-12 rounded-xl border border-gold/30 bg-black/50 px-4 text-base text-warm-white placeholder:text-warm-white/35 font-shop-body focus:outline-none focus:border-gold transition-colors";

  return (
    <div dir="rtl" className="min-h-[100dvh] bg-black text-warm-white flex flex-col">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(var(--gold)/0.14),transparent_65%)]" />

      {/* Logo */}
      <header className="relative pt-6 pb-4 flex justify-center">
        <img src={logoShop} alt="באמונה שלמה" className="h-16 md:h-20 w-auto" />
      </header>

      {/* Full-width image */}
      <div className="relative w-full">
        <img
          src={modelImg}
          alt="מטפחת מעוצבת יוקרתית בגוון ורוד עדין עם שזירת זהב"
          fetchPriority="high"
          className="w-full h-[42vh] md:h-[56vh] object-cover object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/25 to-transparent" />
      </div>

      <main className="relative flex-1 container max-w-3xl mx-auto px-5 pb-6 -mt-10">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-gold/40 bg-gold/10 text-gold text-xs md:text-sm tracking-[0.25em] mb-4">
            <Sparkles className="h-4 w-4" /> הגרלת {monthName}
          </div>

          <h1 className="font-shop text-3xl md:text-5xl leading-tight text-cream mb-2">
            חיפשת מטפחת מעוצבת?
          </h1>
          <p className="font-shop text-xl md:text-2xl text-gold mb-3">
            רגע לפני שאת קונה... אולי תזכי במתנה 🎁
          </p>
          <p className="font-shop-body text-base md:text-lg text-warm-white/75 mb-6 leading-relaxed">
            בכל חודש אנחנו מגרילות מטפחת מעוצבת מבית "באמונה שלמה". ההשתתפות ללא עלות.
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
                <Gift className="h-4 w-4 text-gold" /> נותרו {daysLeft} ימים להגרלה
              </span>
            </div>
          )}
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
            <form onSubmit={submit} className="space-y-3 max-w-xl mx-auto">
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
                className="w-full h-14 rounded-full bg-gradient-gold text-black font-shop font-bold text-lg shadow-gold hover:shadow-gold-lg transition-all disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "🎁 אני רוצה לזכות במטפחת"}
              </button>
              <ul className="space-y-1 text-right font-shop-body text-sm text-warm-white/70">
                <li>✔ ההשתתפות ללא עלות</li>
                <li>✔ זוכה חדשה בכל חודש</li>
                <li>✔ ההכרזה על הזוכה באינסטגרם ובמייל</li>
              </ul>
            </form>
          )}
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



      <footer className="relative border-t border-gold/15 py-2.5 px-4">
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
