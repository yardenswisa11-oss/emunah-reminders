import { Link } from "@/lib/router-compat";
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
        <div className="mx-auto mb-5 flex w-fit items-center gap-2 rounded-full border border-gold/40 bg-black/40 px-4 py-1.5 backdrop-blur-sm">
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
              {/* כפתורי צד */}
              <div className="absolute right-[-3px] top-24 h-14 w-[3px] rounded-l bg-slate-700" />
              <div className="absolute left-[-3px] top-20 h-8 w-[3px] rounded-r bg-slate-700" />
              <div className="absolute left-[-3px] top-32 h-14 w-[3px] rounded-r bg-slate-700" />

              {/* מסך */}
              <div className="relative overflow-hidden rounded-[2rem] bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22600%22><defs><linearGradient id=%22g%22 x1=%220%22 y1=%220%22 x2=%220%22 y2=%221%22><stop offset=%220%22 stop-color=%22%23111827%22/><stop offset=%22100%22 stop-color=%22%23000%22/></linearGradient></defs><rect width=%22400%22 height=%22600%22 fill=%22url(%23g)%22/></svg>')] bg-cover min-h-[560px] px-3 pt-2 pb-4">

                {/* סטטוס-בר */}
                <div className="flex items-center justify-between px-1.5 text-white text-[11px] font-medium tracking-tight">
                  <span className="tabular-nums">{hhmm}</span>
                  <div className="flex items-center gap-1 opacity-90">
                    <Signal className="h-3 w-3" />
                    <Wifi className="h-3 w-3" />
                    <BatteryFull className="h-3.5 w-3.5" />
                  </div>
                </div>

                {/* notch דינמי (Dynamic Island) */}
                <div className="mx-auto mt-1.5 h-6 w-28 rounded-full bg-black ring-1 ring-white/5" />

                {/* שעה גדולה ותאריך */}
                <div className="mt-6 text-center">
                  <div className="text-[13px] font-medium text-white/80">
                    {now.toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long" })}
                  </div>
                  <div className="mt-0.5 text-6xl font-extralight text-white tabular-nums leading-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
                    {hhmm}
                  </div>
                </div>

                {/* מחסנית התראות חיה */}
                <div className="mt-8 space-y-2 min-h-[240px]">
                  {SAMPLE_NOTIFICATIONS.slice(0, visibleCount).map((n, i) => {
                    const isNewest = i === visibleCount - 1;
                    return (
                      <div
                        key={`${pulseKey}-${i}`}
                        className="relative flex items-start gap-2.5 rounded-2xl bg-white/[0.11] p-2.5 backdrop-blur-xl ring-1 ring-white/10 shadow-lg"
                        style={{
                          animation: isNewest
                            ? "heroNotifSlide 0.55s cubic-bezier(0.22, 1, 0.36, 1) both"
                            : "heroNotifPush 0.45s ease-out both",
                        }}
                      >
                        {isNewest && (
                          <span className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-gold/60 animate-[heroNotifGlow_1.2s_ease-out_forwards]" />
                        )}
                        <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-gold to-gold-dark text-base shadow-md">
                          {n.emoji}
                          {isNewest && (
                            <span className="absolute -top-0.5 -left-0.5 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-slate-900 animate-pulse" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-[12px] font-bold text-white">
                              {n.title}
                            </span>
                            <span className="shrink-0 text-[10px] text-slate-400">
                              {isNewest ? "עכשיו" : `לפני ${i + 1} דק׳`}
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-200/90">
                            {n.body}
                          </p>
                          <div className="mt-1 text-[9px] font-medium uppercase tracking-wider text-gold-bright">
                            באמונה שלמה
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Home indicator */}
                <div className="mx-auto mt-4 h-1 w-24 rounded-full bg-white/40" />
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
              className="flex items-center gap-3 rounded-2xl border border-gold/20 bg-white/[0.04] px-4 py-3 backdrop-blur-sm"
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
        @keyframes heroNotifSlide {
          0%   { opacity: 0; transform: translateY(-24px) scale(0.94); filter: blur(4px); }
          60%  { opacity: 1; transform: translateY(2px) scale(1.01); filter: blur(0); }
          100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
        }
        @keyframes heroNotifPush {
          from { transform: translateY(-6px); opacity: 0.6; }
          to   { transform: translateY(0); opacity: 1; }
        }
        @keyframes heroNotifGlow {
          0%   { opacity: 1; box-shadow: 0 0 0 0 hsl(var(--gold) / 0.6); }
          100% { opacity: 0; box-shadow: 0 0 0 12px hsl(var(--gold) / 0); }
        }
      `}</style>
    </section>
  );
};

export default HeroSection;
