import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useGender } from "@/hooks/useGender";
import { Bell, Check, Sparkles, Users, Signal, Wifi, BatteryFull } from "lucide-react";
import { useEffect, useState } from "react";

/**
 * הירו ממוקד-ערך: מסביר בשנייה הראשונה למה צריך את האפליקציה.
 * המסר המרכזי: "תזכורות שלא נותנות לשכוח" — עם הדגמה חיה בטלפון.
 */

const SAMPLE_NOTIFICATIONS = [
  { time: "06:30", emoji: "🌅", title: "ברכות השחר", body: "בוקר טוב! זמן לברכות השחר — להתחיל את היום בהכרת הטוב." },
  { time: "08:00", emoji: "🌙", title: "ראש חודש היום", body: "ראש חודש שמח! זמן להלל, ברכת החודש ותפילה מיוחדת." },
  { time: "13:20", emoji: "🎂", title: "יום הולדת עברי לדני", body: "היום ט״ו בכסלו — יום ההולדת העברי של דני. זמן לברך ולשמח." },
  { time: "14:30", emoji: "🌤️", title: "תפילת מנחה", body: "עצרי רגע באמצע היום — זמן תפילת מנחה לפני השקיעה." },
  { time: "19:45", emoji: "📚", title: "שיעור חדש של הרב מאיר אליהו", body: "עלה עכשיו שיעור חדש — לחצו להאזינה." },
  { time: "20:00", emoji: "📖", title: "חידוש דף יומי", body: "עלה עכשיו חידוש מרתק לפרשת השבוע — להעשרה יומית." },
];

const OUTCOMES_NEUTRAL = [
  "אף תפילה או ברכה לא תישכח",
  "ימי הולדת עבריים ותאריכים חשובים — תמיד בזמן",
  "שבת, ראש חודש ומועדים — מוכנים מראש",
];

const OUTCOMES_FEMALE = [
  "לא תשכחי יותר תפילה או ברכה",
  "ימי הולדת עבריים ותאריכים חשובים — תמיד תדעי",
  "שבת, ראש חודש ומועדים — מוכנה מראש",
];

const OUTCOMES_MALE = [
  "לא תשכח יותר תפילה או ברכה",
  "ימי הולדת עבריים ותאריכים חשובים — תמיד תדע",
  "שבת, ראש חודש ומועדים — מוכן מראש",
];

const HeroSection = () => {
  const { user } = useAuth();
  const { g, isGuest, isFemale } = useGender();

  // שעון חי בתוך מסך הטלפון
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000 * 30);
    return () => clearInterval(id);
  }, []);
  const hhmm = now.toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit", hour12: false });

  // סיבוב ההתראות — התראה חדשה נכנסת כל כמה שניות, כמו בטלפון אמיתי
  const [visibleCount, setVisibleCount] = useState(1);
  const [pulseKey, setPulseKey] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      setVisibleCount((c) => (c >= SAMPLE_NOTIFICATIONS.length ? 1 : c + 1));
      setPulseKey((k) => k + 1);
    }, 2800);
    return () => clearInterval(id);
  }, []);

  const OUTCOMES = isGuest ? OUTCOMES_NEUTRAL : (isFemale ? OUTCOMES_FEMALE : OUTCOMES_MALE);
  // headline & subtitle text (neutral for guests, gendered after signup)
  const headlineLine1 = g("לא תשכחי יותר", "לא תשכח יותר", "אף רגע קדוש");
  const headlineLine2 = g("אף תפילה, ברכה או שיעור", "אף תפילה, ברכה או שיעור", "לא ייעלם מהיומן");
  const subtitle = g(
    "האפליקציה שולחת לך תזכורת עדינה ישר לנעילת המסך — ברגע הנכון, בלי לחשוב על זה.",
    "האפליקציה שולחת לך תזכורת עדינה ישר לנעילת המסך — ברגע הנכון, בלי לחשוב על זה.",
    "האפליקציה שולחת תזכורת עדינה ישר לנעילת המסך — ברגע הנכון, בלי לחשוב על זה."
  );
  const socialProof = g(
    "מצטרפות לאלפי נשים שמקבלות תזכורות יומיות",
    "מצטרפים לאלפי משתמשים שמקבלים תזכורות יומיות",
    "הצטרפו לאלפי משתמשים שמקבלים תזכורות יומיות"
  );
  const guestCta = "הצטרפו חינם";

  const scrollToReminders = () => {
    const el = document.getElementById("reminders");
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.pageYOffset - 90;
    window.scrollTo({ top, behavior: "smooth" });
  };

  return (
    <section
      dir="rtl"
      className="relative overflow-hidden bg-gradient-to-b from-navy-deep via-navy to-background pt-10 pb-14 px-4"
    >
      {/* קישוטי רקע */}
      <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />

      <div className="relative z-10 mx-auto max-w-4xl">
        {/* תג עליון */}
        <div className="mx-auto mb-5 flex w-fit items-center gap-2 rounded-full border border-gold/40 bg-black/40 px-4 py-1.5 backdrop-blur">
          <Sparkles className="h-3.5 w-3.5 text-gold-bright" />
          <span className="text-[11px] font-semibold tracking-wider text-gold-bright">
            תזכורות קדושות ישר לטלפון
          </span>
        </div>

        {/* כותרת ערך חדה */}
        <h1 className="text-center font-heading text-3xl sm:text-4xl md:text-5xl font-extrabold leading-tight text-warm-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">
          {headlineLine1}
          <br />
          <span className="text-gradient-gold">{headlineLine2}</span>
        </h1>

        <p className="mx-auto mt-4 max-w-xl text-center text-base sm:text-lg leading-relaxed text-warm-white/90">
          {subtitle}
        </p>

        {/* תג "חינם" בולט */}
        <div className="mx-auto mt-3 flex w-fit items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-emerald-500 px-3 py-1 shadow-lg shadow-emerald-900/30">
          <Sparkles className="h-3 w-3 text-white" />
          <span className="text-xs font-bold text-white">הצטרפו חינם ב־30 שניות</span>
        </div>


        {/* מוקאפ טלפון גדול */}
        <div className="mt-8 flex justify-center">
          <div className="relative w-full max-w-[320px]">
            {/* הילת זהב סביב הטלפון */}
            <div className="absolute -inset-4 rounded-[3rem] bg-gradient-to-b from-gold/30 via-transparent to-primary/20 blur-2xl" />

            {/* מסגרת הטלפון */}
            <div className="relative rounded-[2.5rem] bg-gradient-to-b from-slate-800 to-slate-950 p-2.5 shadow-2xl ring-1 ring-white/10">
              {/* מסך */}
              <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-b from-slate-900 via-slate-950 to-black min-h-[520px] p-3">
                {/* notch */}
                <div className="mx-auto mb-3 h-5 w-24 rounded-b-2xl bg-black" />

                {/* שעה וכותרת */}
                <div className="mb-4 text-center">
                  <div className="text-4xl font-light text-white">19:45</div>
                  <div className="mt-1 text-[11px] text-slate-400">יום שלישי, א׳ בכסלו</div>
                </div>

                {/* התראות */}
                <div className="space-y-2">
                  {SAMPLE_NOTIFICATIONS.map((n, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2.5 rounded-2xl bg-white/[0.09] p-2.5 backdrop-blur-md ring-1 ring-white/10"
                      style={{
                        animation: `heroNotifIn 0.6s ease-out ${0.3 + i * 0.25}s both`,
                      }}
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-gold to-gold-dark text-base shadow-md">
                        {n.emoji}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-[12px] font-bold text-white">
                            {n.title}
                          </span>
                          <span className="shrink-0 text-[10px] text-slate-400">{n.time}</span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-300">
                          {n.body}
                        </p>
                        <div className="mt-1 text-[9px] font-medium uppercase tracking-wider text-gold-bright">
                          באמונה שלמה
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* תווית "התראה חיה" */}
            <div className="absolute -top-2 -right-2 flex items-center gap-1.5 rounded-full bg-gold px-3 py-1 text-[10px] font-bold text-navy-deep shadow-lg">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-navy-deep opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-navy-deep" />
              </span>
              דוגמה חיה
            </div>
          </div>
        </div>

        {/* 3 תוצאות — לא פיצ'רים */}
        <ul className="mx-auto mt-8 max-w-md space-y-2.5">
          {OUTCOMES.map((o, i) => (
            <li
              key={i}
              className="flex items-center gap-3 rounded-2xl border border-gold/20 bg-white/[0.04] px-4 py-3 backdrop-blur"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold/20 text-gold-bright">
                <Check className="h-4 w-4" strokeWidth={3} />
              </div>
              <span className="text-sm font-medium text-warm-white">{o}</span>
            </li>
          ))}
        </ul>

        {/* CTA יחיד + הוכחה חברתית */}
        <div className="mx-auto mt-8 flex max-w-md flex-col items-center gap-3">
          {user ? (
            <button
              onClick={scrollToReminders}
              className="group relative flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-gold px-8 py-4 text-base font-bold text-navy-deep shadow-gold-lg transition-all active:scale-[0.98]"
            >
              <Bell className="h-5 w-5" />
              {g("הגדירי את התזכורת הראשונה שלך", "הגדר את התזכורת הראשונה שלך")}
            </button>
          ) : (
            <Link
              to="/auth"
              className="group relative flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-gold px-8 py-4 text-base font-bold text-navy-deep shadow-gold-lg transition-all active:scale-[0.98]"
            >
              <Sparkles className="h-5 w-5" />
              {guestCta}
            </Link>
          )}

          <div className="flex items-center gap-2 text-xs text-warm-white/70">
            <Users className="h-3.5 w-3.5 text-gold-bright" />
            <span>{socialProof}</span>

          </div>
        </div>
      </div>

      <style>{`
        @keyframes heroNotifIn {
          from { opacity: 0; transform: translateY(-8px) scale(0.96); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </section>
  );
};

export default HeroSection;
