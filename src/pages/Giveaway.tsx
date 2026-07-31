import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Crown, Gem, Sparkles, CalendarHeart, Instagram, Loader2, Check, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import heroImage from "@/assets/giveaway-hero.jpg";
import logoShop from "@/assets/logo-shop.png";

const INSTAGRAM_URL = "https://www.instagram.com/b.emuna.shlema.store";
const TIKTOK_URL = "https://www.tiktok.com/@b.emuna.shlema";

/* Gentle reveal on scroll */
const Reveal = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-[900ms] ease-out ${
        shown ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
      }`}
    >
      {children}
    </div>
  );
};

const GoldRule = () => (
  <div className="mx-auto my-6 h-px w-24 bg-gradient-to-l from-transparent via-gold to-transparent" />
);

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

  const scrollToForm = () => {
    document.getElementById("giveaway-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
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
    } catch (err) {
      console.error(err);
      toast.error("ההרשמה נכשלה, נסי שוב");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full h-14 rounded-xl border border-gold/30 bg-black/50 px-5 text-warm-white placeholder:text-warm-white/35 font-shop-body focus:outline-none focus:border-gold transition-colors";

  return (
    <div dir="rtl" className="min-h-screen bg-black text-warm-white">
      {/* ============ HERO ============ */}
      <header className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(var(--gold)/0.14),transparent_65%)]" />
        <div className="container max-w-6xl mx-auto px-4 pt-10 pb-16 md:py-20 relative">
          <img src={logoShop} alt="באמונה שלמה" className="h-16 md:h-20 w-auto mx-auto mb-10" />

          <div className="grid md:grid-cols-2 gap-10 md:gap-14 items-center">
            <Reveal>
              <div className="text-center md:text-right">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-gold/40 bg-gold/10 text-gold text-[11px] tracking-[0.3em] mb-6">
                  <Sparkles className="h-3.5 w-3.5" /> הגרלת {monthName}
                </div>

                <h1 className="font-shop text-4xl md:text-6xl leading-[1.15] text-cream mb-4">
                  חיפשת מטפחת מעוצבת?
                </h1>
                <p className="font-shop text-xl md:text-2xl text-gold mb-5">
                  רגע לפני שאת קונה... אולי תזכי במטפחת במתנה.
                </p>
                <p className="font-shop-body text-warm-white/75 text-base md:text-lg leading-relaxed max-w-md mx-auto md:mx-0">
                  בכל חודש אנחנו מגרילות מטפחת מעוצבת מבית "באמונה שלמה".
                </p>

                <button
                  onClick={scrollToForm}
                  className="mt-9 inline-flex items-center justify-center gap-2 h-16 px-12 rounded-full bg-gradient-gold text-black font-shop font-bold text-lg shadow-gold hover:shadow-gold-lg hover:scale-[1.02] transition-all"
                >
                  אני רוצה להשתתף
                  <ArrowLeft className="h-5 w-5" />
                </button>

                <p className="mt-4 text-xs text-warm-white/45 font-shop-body">
                  ההשתתפות ללא עלות · ההרשמה נסגרת בסוף החודש
                </p>
              </div>
            </Reveal>

            <Reveal delay={150}>
              <div className="relative mx-auto max-w-sm md:max-w-none">
                <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-gold/25 via-transparent to-gold/10 blur-xl" />
                <div className="relative rounded-[1.75rem] overflow-hidden border border-gold/25">
                  <img
                    src={heroImage}
                    alt="מטפחת מעוצבת יוקרתית בגווני שמנת וזהב"
                    width={1024}
                    height={1280}
                    fetchPriority="high"
                    className="w-full h-auto object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </header>

      {/* ============ WHY ============ */}
      <section className="py-16 md:py-24 border-t border-gold/10">
        <div className="container max-w-5xl mx-auto px-4 text-center">
          <Reveal>
            <h2 className="font-shop text-3xl md:text-4xl text-cream">למה לקנות אם אפשר לזכות?</h2>
            <GoldRule />
          </Reveal>

          <div className="grid sm:grid-cols-3 gap-6 md:gap-8 mt-10">
            {[
              { Icon: Gem, title: "עיצוב ייחודי", text: "כל מטפחת נבחרת ומעוצבת בקפידה — בגזרות ובגוונים שלא תמצאי במקום אחר." },
              { Icon: Crown, title: "איכות גבוהה", text: "בדים נעימים, תפירה מדויקת ונפילה מושלמת שנשארת יפה לאורך זמן." },
              { Icon: CalendarHeart, title: "הגרלה חדשה בכל חודש", text: "מדי חודש מטפחת אחרת מוגרלת בין הנרשמות. ההשתתפות נשמרת גם לחודש הבא." },
            ].map(({ Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 120}>
                <div className="h-full rounded-2xl border border-gold/20 bg-gradient-to-b from-white/[0.04] to-transparent p-7 hover:border-gold/50 transition-colors">
                  <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-gold/40 bg-gold/10">
                    <Icon className="h-6 w-6 text-gold" />
                  </div>
                  <h3 className="font-shop text-xl text-gold mb-2">{title}</h3>
                  <p className="font-shop-body text-sm text-warm-white/70 leading-relaxed">{text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ PRIZE ============ */}
      <section className="py-16 md:py-24 bg-gradient-to-b from-transparent via-gold/[0.05] to-transparent">
        <div className="container max-w-4xl mx-auto px-4">
          <Reveal>
            <div className="relative rounded-[2rem] border border-gold/30 bg-black/60 overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(var(--gold)/0.12),transparent_70%)]" />
              <div className="relative grid md:grid-cols-2">
                <div className="aspect-[4/5] md:aspect-auto overflow-hidden">
                  <img
                    src={heroImage}
                    alt={`המטפחת המוגרלת בחודש ${monthName}`}
                    loading="lazy"
                    width={1024}
                    height={1280}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="p-8 md:p-12 text-center md:text-right flex flex-col justify-center">
                  <span className="text-[11px] tracking-[0.3em] text-gold/80 mb-3">פרס החודש</span>
                  <h2 className="font-shop text-3xl md:text-4xl text-cream mb-4">
                    מטפחת המשי בגוון שמנת–זהב
                  </h2>
                  <p className="font-shop-body text-warm-white/70 leading-relaxed mb-7">
                    דגם יוקרתי מהקולקציה החדשה — משי רך עם שזירת זהב עדינה, בגזרה שמחמיאה לכל פנים.
                    זוכה אחת בלבד בכל חודש.
                  </p>
                  <button
                    onClick={scrollToForm}
                    className="h-14 px-10 rounded-full bg-gradient-gold text-black font-shop font-bold shadow-gold hover:shadow-gold-lg transition-all self-center md:self-start"
                  >
                    אני רוצה לזכות
                  </button>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ BRAND STORY ============ */}
      <section className="py-16 md:py-24 border-y border-gold/10">
        <div className="container max-w-3xl mx-auto px-4 text-center">
          <Reveal>
            <Crown className="h-8 w-8 text-gold mx-auto mb-5" />
            <h2 className="font-shop text-3xl md:text-4xl text-cream">המטפחת שלך היא הכתר שלך</h2>
            <GoldRule />
            <p className="font-shop-body text-warm-white/75 leading-[1.9] text-base md:text-lg">
              "באמונה שלמה" נולד מתוך אמונה פשוטה: כיסוי ראש הוא לא רק בגד — הוא הכתר שאת עוטה על עצמך
              כל בוקר מחדש. לכן כל מטפחת אצלנו נבחרת בקפידה, בבדים משובחים ובגוונים שמחמיאים, כדי
              שתרגישי מכובדת, נשית ומיוחדת — בכל יום ובכל אירוע.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ============ HOW IT WORKS ============ */}
      <section className="py-16 md:py-24">
        <div className="container max-w-4xl mx-auto px-4 text-center">
          <Reveal>
            <h2 className="font-shop text-3xl md:text-4xl text-cream">איך זה עובד?</h2>
            <GoldRule />
          </Reveal>
          <div className="grid sm:grid-cols-3 gap-6 mt-10">
            {["נרשמות בטופס הקצר", "עוקבות אחרי באמונה שלמה", "ממתינות להגרלה בסוף החודש"].map((step, i) => (
              <Reveal key={step} delay={i * 120}>
                <div className="rounded-2xl border border-gold/15 p-7 h-full">
                  <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-gold text-black font-shop font-bold text-lg">
                    {i + 1}
                  </div>
                  <p className="font-shop-body text-warm-white/80">{step}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ FORM ============ */}
      <section id="giveaway-form" className="py-16 md:py-24 scroll-mt-10">
        <div className="container max-w-xl mx-auto px-4">
          <Reveal>
            <div className="rounded-[2rem] border border-gold/30 bg-gradient-to-b from-white/[0.05] to-black/40 p-7 md:p-10">
              <div className="text-center mb-8">
                <span className="text-[11px] tracking-[0.3em] text-gold/80">הרשמה להגרלה</span>
                <h2 className="font-shop text-3xl md:text-4xl text-cream mt-3">הצטרפי להגרלה החודשית</h2>
                <p className="font-shop-body text-sm text-warm-white/60 mt-3">
                  ההרשמה לוקחת פחות מדקה. הזוכה מקבלת הודעה אישית בסוף החודש.
                </p>
              </div>

              {done ? (
                <div className="text-center py-8">
                  <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-gold/50 bg-gold/10">
                    <Check className="h-8 w-8 text-gold" />
                  </div>
                  <h3 className="font-shop text-2xl text-gold mb-2">את בפנים 💛</h3>
                  <p className="font-shop-body text-warm-white/70">
                    נרשמת להגרלת {monthName}. עקבי אחרינו באינסטגרם כדי לראות את הכרזת הזוכה.
                  </p>
                  <a
                    href={INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 inline-flex items-center gap-2 h-12 px-8 rounded-full border border-gold/40 text-gold hover:bg-gold/10 transition-colors font-shop"
                  >
                    <Instagram className="h-4 w-4" /> לעקוב באינסטגרם
                  </a>
                </div>
              ) : (
                <form onSubmit={submit} className="space-y-4">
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
                  <input
                    className={inputClass}
                    type="email"
                    placeholder="אימייל"
                    value={form.email}
                    maxLength={255}
                    required
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />

                  <label className="flex items-start gap-3 text-right cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={form.consent}
                      onChange={(e) => setForm({ ...form, consent: e.target.checked })}
                      className="mt-1 h-4 w-4 accent-[hsl(var(--gold))]"
                    />
                    <span className="font-shop-body text-xs text-warm-white/60 leading-relaxed">
                      אני מאשרת קבלת עדכונים על הגרלות, קולקציות חדשות ומבצעים מבית "באמונה שלמה".
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-16 rounded-full bg-gradient-gold text-black font-shop font-bold text-lg shadow-gold hover:shadow-gold-lg transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "הצטרפי להגרלה"}
                  </button>

                  <p className="text-center text-[11px] text-warm-white/40 font-shop-body">
                    בהרשמה את מאשרת את{" "}
                    <Link to="/terms" className="text-gold/80 hover:underline">
                      תקנון ההגרלה
                    </Link>{" "}
                    ואת{" "}
                    <Link to="/privacy" className="text-gold/80 hover:underline">
                      מדיניות הפרטיות
                    </Link>
                    .
                  </p>
                </form>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============ COMING SOON ============ */}
      <section className="py-16 md:py-20 border-t border-gold/10">
        <div className="container max-w-2xl mx-auto px-4 text-center">
          <Reveal>
            <span className="text-[11px] tracking-[0.3em] text-gold/80">בקרוב</span>
            <h2 className="font-shop text-3xl md:text-4xl text-cream mt-3">החנות המלאה תיפתח בדצמבר</h2>
            <GoldRule />
            <p className="font-shop-body text-warm-white/70 leading-relaxed">
              עד אז תוכלי להשתתף בהגרלות ולהיות הראשונה לדעת כשהקולקציה תעלה לאוויר.
            </p>
            <button
              onClick={scrollToForm}
              className="mt-8 h-14 px-10 rounded-full border border-gold/50 text-gold font-shop hover:bg-gold/10 transition-colors"
            >
              אני רוצה להשתתף
            </button>
          </Reveal>
        </div>
      </section>

      {/* ============ FOOTER ============ */}
      <footer className="border-t border-gold/15 py-10 px-4">
        <div className="container max-w-4xl mx-auto text-center">
          <img src={logoShop} alt="באמונה שלמה" loading="lazy" className="h-14 w-auto mx-auto mb-6 opacity-90" />
          <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-shop-body mb-6">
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
            <a href={`${INSTAGRAM_URL}`} target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">
              יצירת קשר
            </a>
          </nav>
          <p className="text-xs text-warm-white/50">
            © {new Date().getFullYear()} באמונה שלמה · כל הזכויות שמורות | ט.ל.ח
          </p>
        </div>
      </footer>

      {/* ============ STICKY CTA (mobile) ============ */}
      {!done && (
        <div className="fixed bottom-0 inset-x-0 z-40 md:hidden p-3 bg-gradient-to-t from-black via-black/95 to-transparent">
          <button
            onClick={scrollToForm}
            className="w-full h-14 rounded-full bg-gradient-gold text-black font-shop font-bold shadow-gold-lg"
          >
            אני רוצה להשתתף בהגרלה
          </button>
        </div>
      )}
      <div className="h-20 md:hidden" />
    </div>
  );
};

export default Giveaway;
