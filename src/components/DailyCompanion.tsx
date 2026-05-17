import { useEffect, useMemo, useState } from "react";
import { Sun, Coffee, Sunset, Moon, Heart, Check, Sparkles, Bell, BellOff, BellRing } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useDailyCompanionReminders, COMPANION_TIMES } from "@/hooks/useDailyCompanionReminders";
import StrengthChallenges from "@/components/StrengthChallenges";

type StageId = "morning" | "midday" | "evening" | "night";

interface Stage {
  id: StageId;
  hours: [number, number]; // start inclusive, end exclusive
  icon: typeof Sun;
  title: string;
  subtitle: string;
  prayer: { name: string; text: string };
  action: string;
  quotes: string[];
}

const STAGES: Stage[] = [
  {
    id: "morning",
    hours: [4, 12],
    icon: Sun,
    title: "פתיחת היום",
    subtitle: "מודה אני · ברכות השחר",
    prayer: {
      name: "מודה אני",
      text: "מוֹדָה אֲנִי לְפָנֶיךָ מֶלֶךְ חַי וְקַיָּם, שֶׁהֶחֱזַרְתָּ בִּי נִשְׁמָתִי בְּחֶמְלָה — רַבָּה אֱמוּנָתֶךָ.",
    },
    action: "אמרתי מודה אני",
    quotes: [
      "כל יום הוא בריאה חדשה — קומי באור ובשמחה ✨",
      "'פִּתְחוּ לִי שַׁעֲרֵי צֶדֶק' — היום נפתח בשבילך",
      "הנשמה שלך חזרה אלייך נקייה. תני לה יום של אור 🌅",
      "תפילת הבוקר היא המפתח לשערי שמיים 🙏",
    ],
  },
  {
    id: "midday",
    hours: [12, 17],
    icon: Coffee,
    title: "אמצע היום",
    subtitle: "תפילת מנחה · רגע של עצירה",
    prayer: {
      name: "פסוק לעצירה",
      text: "שִׁוִּיתִי ה' לְנֶגְדִּי תָמִיד — קחי נשימה עמוקה, את לא לבד.",
    },
    action: "התפללתי מנחה",
    quotes: [
      "באמצע הריצה — עצרי, נשמי, הודי 💫",
      "כל מעשה קטן הוא קומה בבית הקדושה",
      "'עִבְדוּ אֶת ה' בְּשִׂמְחָה' — חיוך אחד מאיר עולם 💛",
      "את אהובה ומלווה גם עכשיו, באמצע הכל",
    ],
  },
  {
    id: "evening",
    hours: [17, 21],
    icon: Sunset,
    title: "ערב",
    subtitle: "תפילת ערבית · סיכום היום",
    prayer: {
      name: "הודיה",
      text: "תּוֹדָה לְךָ ה' עַל יוֹם שֶׁעָבַר, עַל הַחַיִּים, עַל הַנְּשִׁימָה, עַל כָּל טוֹב.",
    },
    action: "סיכמתי את היום",
    quotes: [
      "מה הדבר היפה שקרה לך היום? תני לו מקום ⭐",
      "'הַפּוֹרֵשׂ סֻכַּת שָׁלוֹם' — שבי ונוחי 🌙",
      "סלחי לעצמך על מה שלא הספקת — מחר יום חדש",
      "כל שעה של תפילה היא נצח של אור 🕯️",
    ],
  },
  {
    id: "night",
    hours: [21, 28], // 28 mod 24 → handles past midnight
    icon: Moon,
    title: "סיום יום",
    subtitle: "קריאת שמע על המיטה",
    prayer: {
      name: "המפיל",
      text: "בְּיָדְךָ אַפְקִיד רוּחִי — מסרי את היום לבורא ותנוחי בשלווה. שמע ישראל ה' אלוקינו ה' אחד.",
    },
    action: "אמרתי שמע על המיטה",
    quotes: [
      "לילה טוב, נשמה יקרה — שינה מתוקה ומבורכת 🌌",
      "סלחי, השלימי, נשמי — מחר יום של חסד",
      "'בְּיָדְךָ אַפְקִיד רוּחִי' — לילה של מנוחה אמיתית 💫",
    ],
  },
];

const getCurrentStageIdx = () => {
  const h = new Date().getHours();
  for (let i = 0; i < STAGES.length; i++) {
    const [s, e] = STAGES[i].hours;
    const hour = h < 4 ? h + 24 : h; // pre-dawn → treat as continuation of night
    if (hour >= s && hour < e) return i;
  }
  return 3; // fallback night
};

const todayKey = () => new Date().toISOString().slice(0, 10);

const DailyCompanion = () => {
  const [currentIdx, setCurrentIdx] = useState(getCurrentStageIdx());
  const { permission, enable } = useDailyCompanionReminders();
  const [done, setDone] = useState<Record<StageId, boolean>>({
    morning: false,
    midday: false,
    evening: false,
    night: false,
  });

  // Load today's progress from localStorage
  useEffect(() => {
    const key = `daily_companion_${todayKey()}`;
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        setDone(JSON.parse(saved));
      } catch {}
    }
    const interval = setInterval(() => setCurrentIdx(getCurrentStageIdx()), 60_000);
    return () => clearInterval(interval);
  }, []);

  const toggleDone = (id: StageId) => {
    const next = { ...done, [id]: !done[id] };
    setDone(next);
    localStorage.setItem(`daily_companion_${todayKey()}`, JSON.stringify(next));
  };

  const stage = STAGES[currentIdx];
  const Icon = stage.icon;

  const quote = useMemo(() => {
    const seed = new Date().toDateString().length + stage.id.length;
    return stage.quotes[seed % stage.quotes.length];
  }, [stage]);

  const completedCount = Object.values(done).filter(Boolean).length;

  return (
    <section id="companion" className="px-4 py-8 max-w-4xl mx-auto scroll-mt-24">
      {/* Prominent section banner */}
      <div className="relative mb-6 rounded-2xl overflow-hidden border-2 border-gold/60 bg-gradient-to-br from-royal-purple via-navy-deep to-sapphire shadow-gold-lg">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,hsl(var(--gold)/0.25),transparent_50%),radial-gradient(circle_at_80%_80%,hsl(var(--gold)/0.2),transparent_50%)]" />
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-gold to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-gold to-transparent" />
        <div className="relative px-5 py-6 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-gradient-gold text-navy-deep font-bold text-[11px] tracking-[0.2em] shadow-gold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            פרק יומי
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-gradient-gold leading-tight mb-1">
            ✦ הליווי היומי שלך ✦
          </h2>
          <p className="text-sm sm:text-base text-warm-white/85 max-w-md mx-auto">
            ארבעה שלבים של אור — בוקר, צהריים, ערב ולילה
          </p>
        </div>
      </div>

      {/* Intro / How-to */}
      <div className="mb-4 rounded-xl border border-gold/40 bg-gradient-to-br from-gold/10 via-black/40 to-transparent p-4 sm:p-5">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-5 h-5 text-gold" />
          <h2 className="font-heading text-lg sm:text-xl font-bold text-gold">
            איך עובד הליווי היומי?
          </h2>
        </div>
        <p className="text-sm sm:text-base text-warm-white/90 leading-relaxed mb-3">
          הליווי היומי מחולק ל-4 שלבים — <strong className="text-gold">בוקר, צהריים, ערב ולילה</strong>.
          בכל שלב מחכה לך תפילה קצרה, משפט של חיזוק ופעולה אחת קטנה לסמן ✓.
        </p>
        <ul className="space-y-1.5 text-xs sm:text-sm text-warm-white/85">
          <li className="flex gap-2"><span className="text-gold">1.</span> הפעילי <strong>תזכורות יומיות</strong> כדי לקבל התראה בכל שלב.</li>
          <li className="flex gap-2"><span className="text-gold">2.</span> קראי את התפילה והמשפט להיום.</li>
          <li className="flex gap-2"><span className="text-gold">3.</span> סמני <strong>"ביצעתי"</strong> וצברי 4 שלבים ביום ✦</li>
          <li className="flex gap-2"><span className="text-gold">4.</span> אפשר לדפדף בין השלבים גם בלוח התחתון.</li>
        </ul>
      </div>

      {/* Hero card — current stage */}
      <Card className="relative overflow-hidden border-0 bg-gradient-night shadow-gold-lg animate-fade-in-up">
        <div className="absolute inset-0 rounded-lg border border-gold/40 pointer-events-none" />
        <div className="absolute inset-[3px] rounded-lg border border-gold/20 pointer-events-none" />
        <div className="absolute -top-16 -left-16 w-48 h-48 bg-gold/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-16 -right-16 w-48 h-48 bg-royal-purple/30 rounded-full blur-3xl" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 h-[2px] w-32 bg-gradient-to-r from-transparent via-gold to-transparent" />

        <div className="relative p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="relative">
              <div className="absolute inset-0 bg-gold/40 rounded-full blur-md animate-pulse-glow" />
              <div className="relative w-14 h-14 rounded-full bg-gradient-gold flex items-center justify-center shadow-divine animate-float">
                <Icon className="w-7 h-7 text-navy-deep" />
              </div>
            </div>
            <div>
              <p className="text-xs font-bold text-gold tracking-[0.2em] uppercase">
                ✦ שלב נוכחי ✦
              </p>
              <h2 className="font-display text-2xl font-bold text-white" style={{ textShadow: "0 2px 8px rgba(0,0,0,0.6)" }}>
                {stage.title}
              </h2>
              <p className="text-sm text-gold/90">{stage.subtitle}</p>
            </div>
          </div>

          {/* Reminders toggle / status */}
          {permission === "granted" ? (
            <div className="w-full mb-4 p-3 rounded-lg border border-gold/60 bg-gradient-to-br from-gold/25 via-gold/10 to-transparent shadow-gold">
              <div className="flex items-center gap-2 mb-2">
                <div className="relative">
                  <div className="absolute inset-0 bg-gold/40 rounded-full blur-md animate-pulse-glow" />
                  <div className="relative w-8 h-8 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
                    <Check className="w-4 h-4 text-navy-deep" strokeWidth={3} />
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-gradient-gold leading-tight">
                    ✦ את כבר רשומה לתזכורות ✦
                  </p>
                  <p className="text-[11px] text-warm-white/80 leading-tight">
                    אקבלי התראה ב-4 השלבים האלה כל יום:
                  </p>
                </div>
                <BellRing className="w-5 h-5 text-gold shrink-0" />
              </div>
              <div className="flex flex-wrap gap-1.5 justify-center">
                {COMPANION_TIMES.map((t, i) => {
                  const labels = ["בוקר", "צהריים", "ערב", "לילה"];
                  return (
                    <div
                      key={i}
                      className="flex items-center gap-1 px-2 py-1 rounded-full bg-navy-deep/60 border border-gold/40"
                    >
                      <span className="text-[10px] text-gold/80">{labels[i]}</span>
                      <span className="text-[11px] font-bold text-white">
                        {t.hour.toString().padStart(2, "0")}:{t.minute.toString().padStart(2, "0")}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <button
              onClick={() => permission !== "unsupported" && enable()}
              disabled={permission === "unsupported"}
              className="w-full mb-4 p-3 rounded-lg border bg-black/30 border-gold/30 hover:bg-black/50 active:scale-[0.99] flex items-center justify-between gap-3 text-right transition-all"
            >
              <div className="flex items-center gap-2">
                {permission === "denied" || permission === "unsupported" ? (
                  <BellOff className="w-5 h-5 text-gold/60" />
                ) : (
                  <Bell className="w-5 h-5 text-gold animate-pulse" />
                )}
                <div>
                  <p className="text-xs font-bold text-gold">
                    {permission === "denied"
                      ? "ההתראות חסומות"
                      : permission === "unsupported"
                      ? "הדפדפן לא תומך"
                      : "הפעילי תזכורות יומיות"}
                  </p>
                  <p className="text-[11px] text-white/80 leading-tight">
                    {COMPANION_TIMES.map((t) => `${t.hour.toString().padStart(2, "0")}:${t.minute.toString().padStart(2, "0")}`).join(" · ")}
                  </p>
                </div>
              </div>
              {permission !== "unsupported" && permission !== "denied" && (
                <span className="text-xs font-bold text-navy-deep bg-gradient-gold px-3 py-1.5 rounded-md whitespace-nowrap">
                  הפעל
                </span>
              )}
            </button>
          )}


          <div className="mb-5 p-4 rounded-lg bg-black/30 border border-gold/20">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-gold" />
              <span className="text-xs font-bold text-gold uppercase tracking-wider">משפט להיום</span>
            </div>
            <p className="font-display text-lg text-white leading-relaxed" style={{ textShadow: "0 2px 6px rgba(0,0,0,0.6)" }}>
              {quote}
            </p>
          </div>

          {/* Prayer */}
          <div className="mb-5 p-4 rounded-lg bg-gradient-to-br from-gold/10 to-transparent border border-gold/30">
            <div className="flex items-center gap-2 mb-2">
              <Heart className="w-4 h-4 text-gold" />
              <span className="text-xs font-bold text-gold uppercase tracking-wider">{stage.prayer.name}</span>
            </div>
            <p className="font-display text-base sm:text-lg text-white leading-loose" style={{ textShadow: "0 1px 4px rgba(0,0,0,0.5)" }}>
              {stage.prayer.text}
            </p>
          </div>

          {/* Action */}
          <button
            onClick={() => toggleDone(stage.id)}
            className={cn(
              "w-full py-3 rounded-lg font-bold text-sm transition-all active:scale-95 flex items-center justify-center gap-2",
              done[stage.id]
                ? "bg-gradient-gold text-navy-deep shadow-gold"
                : "bg-black/40 text-gold border-2 border-gold/40 hover:bg-black/60"
            )}
          >
            {done[stage.id] && <Check className="w-4 h-4" strokeWidth={3} />}
            {done[stage.id] ? "✦ יישר כוח! ✦" : stage.action}
          </button>
        </div>

        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[2px] w-32 bg-gradient-to-r from-transparent via-gold to-transparent" />
      </Card>

      {/* Day timeline */}
      <div className="mt-4 grid grid-cols-4 gap-2">
        {STAGES.map((s, i) => {
          const SIcon = s.icon;
          const isCurrent = i === currentIdx;
          const isDone = done[s.id];
          return (
            <button
              key={s.id}
              onClick={() => setCurrentIdx(i)}
              className={cn(
                "flex flex-col items-center gap-1 p-2 rounded-lg border transition-all",
                isCurrent
                  ? "bg-gradient-gold/20 border-gold shadow-gold"
                  : "bg-card/40 border-border hover:border-gold/50",
              )}
            >
              <div className={cn(
                "relative w-9 h-9 rounded-full flex items-center justify-center",
                isDone ? "bg-gradient-gold" : "bg-black/30 border border-gold/30"
              )}>
                <SIcon className={cn("w-4 h-4", isDone ? "text-navy-deep" : "text-gold")} />
                {isDone && (
                  <Check className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-gold rounded-full text-navy-deep p-0.5" strokeWidth={3} />
                )}
              </div>
              <span className="text-[10px] font-bold text-foreground leading-tight text-center">
                {s.title}
              </span>
            </button>
          );
        })}
      </div>

      {completedCount > 0 && (
        <p className="mt-3 text-center text-xs text-gold font-semibold">
          ✦ השלמת {completedCount} מתוך 4 שלבי היום ✦
        </p>
      )}

      {/* Chapter divider */}
      <div className="relative mt-12 mb-6">
        <div className="flex items-center gap-3" aria-hidden>
          <div className="h-px flex-1 bg-gradient-to-l from-gold/60 to-transparent" />
          <span className="text-gold text-lg">✦</span>
          <div className="h-px flex-1 bg-gradient-to-r from-gold/60 to-transparent" />
        </div>
        <div className="relative mt-4 rounded-2xl overflow-hidden border-2 border-gold/60 bg-gradient-to-br from-sapphire via-navy-deep to-royal-purple shadow-gold-lg">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,hsl(var(--gold)/0.25),transparent_50%),radial-gradient(circle_at_20%_80%,hsl(var(--gold)/0.2),transparent_50%)]" />
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-gold to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-gold to-transparent" />
          <div className="relative px-5 py-6 text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-gradient-gold text-navy-deep font-bold text-[11px] tracking-[0.2em] shadow-gold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              פרק חיזוק
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-gradient-gold leading-tight mb-1">
              ✦ אתגרי החיזוק שלך ✦
            </h2>
            <p className="text-sm sm:text-base text-warm-white/85 max-w-md mx-auto">
              סמני, צברי רצף, ובני קומה בבית הקדושה
            </p>
          </div>
        </div>
      </div>

      {/* Strength challenges — integrated */}
      <StrengthChallenges embedded />
    </section>
  );
};

export default DailyCompanion;
