import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useGender } from "@/hooks/useGender";
import {
  Trophy,
  Flame,
  Check,
  Plus,
  Minus,
  BookOpen,
  Heart,
  HandHeart,
  Sparkles,
  Star,
  RotateCcw,
  CalendarDays,
} from "lucide-react";

type ChallengeKind = "check" | "counter";
type Period = "daily" | "weekly";

interface Challenge {
  id: string;
  title: string;
  description: string;
  period: Period;
  kind: ChallengeKind;
  goal: number; // for counter; for check goal=1
  icon: typeof Trophy;
  reward: string;
  category: "tehillim" | "tefila" | "tzedaka" | "torah" | "chizuk";
}

const CHALLENGES: Challenge[] = [
  {
    id: "tehillim-daily",
    title: "פרק תהילים יומי",
    description: "פרק אחד ביום פותח שערי שמיים",
    period: "daily",
    kind: "check",
    goal: 1,
    icon: BookOpen,
    reward: "✦ שמירה רוחנית ✦",
    category: "tehillim",
  },
  {
    id: "modeh-ani",
    title: "מודה אני בבוקר",
    description: "פתיחת היום בהודיה",
    period: "daily",
    kind: "check",
    goal: 1,
    icon: Sparkles,
    reward: "✦ יום של אור ✦",
    category: "tefila",
  },
  {
    id: "shema-night",
    title: "קריאת שמע על המיטה",
    description: "סיום היום בשמירה",
    period: "daily",
    kind: "check",
    goal: 1,
    icon: Star,
    reward: "✦ לילה שמור ✦",
    category: "tefila",
  },
  {
    id: "tzedaka-daily",
    title: "צדקה יומית",
    description: "אפילו מטבע קטן — פותח שערים",
    period: "daily",
    kind: "check",
    goal: 1,
    icon: HandHeart,
    reward: "✦ הצלה ממוות ✦",
    category: "tzedaka",
  },
  {
    id: "chesed-words",
    title: "מילה טובה לאדם",
    description: "חיוך, מחמאה, ברכה",
    period: "daily",
    kind: "check",
    goal: 1,
    icon: Heart,
    reward: "✦ אהבת ישראל ✦",
    category: "chizuk",
  },
  {
    id: "tehillim-weekly",
    title: "20 פרקי תהילים בשבוע",
    description: "צברי פרקים לאורך השבוע",
    period: "weekly",
    kind: "counter",
    goal: 20,
    icon: BookOpen,
    reward: "✦ עטרת מלכות ✦",
    category: "tehillim",
  },
  {
    id: "amen-weekly",
    title: "100 אמנים בשבוע",
    description: "סמני בכל פעם שאמרת אמן אחרי ברכה",
    period: "weekly",
    kind: "counter",
    goal: 100,
    icon: Sparkles,
    reward: "✦ ברכה גדולה ✦",
    category: "tefila",
  },
  {
    id: "torah-weekly",
    title: "5 שיעורי תורה בשבוע",
    description: "שיעור קצר ביום, או הרבה ביום אחד",
    period: "weekly",
    kind: "counter",
    goal: 5,
    icon: BookOpen,
    reward: "✦ אור התורה ✦",
    category: "torah",
  },
];

const todayKey = () => new Date().toISOString().slice(0, 10);
const weekKey = () => {
  const d = new Date();
  const day = d.getDay(); // 0=Sun
  const sunday = new Date(d);
  sunday.setDate(d.getDate() - day);
  return sunday.toISOString().slice(0, 10);
};

const STORAGE_PROGRESS = "strength_challenges_progress_v1";
const STORAGE_STREAK = "strength_challenges_streak_v1";

type Progress = Record<string, { value: number; key: string }>;
type Streak = { count: number; lastDay: string };

const loadProgress = (): Progress => {
  try {
    const raw = localStorage.getItem(STORAGE_PROGRESS);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {};
};
const loadStreak = (): Streak => {
  try {
    const raw = localStorage.getItem(STORAGE_STREAK);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { count: 0, lastDay: "" };
};

interface StrengthChallengesProps {
  embedded?: boolean;
}

const StrengthChallenges = ({ embedded = false }: StrengthChallengesProps) => {
  const { g } = useGender();
  const [progress, setProgress] = useState<Progress>({});
  const [streak, setStreak] = useState<Streak>({ count: 0, lastDay: "" });
  const [filter, setFilter] = useState<"all" | Period>("all");

  useEffect(() => {
    setProgress(loadProgress());
    setStreak(loadStreak());
  }, []);

  const save = (next: Progress) => {
    setProgress(next);
    try {
      localStorage.setItem(STORAGE_PROGRESS, JSON.stringify(next));
    } catch {}
  };

  const getValue = (c: Challenge) => {
    const k = c.period === "daily" ? todayKey() : weekKey();
    const p = progress[c.id];
    if (!p || p.key !== k) return 0;
    return p.value;
  };

  const setValue = (c: Challenge, value: number) => {
    const k = c.period === "daily" ? todayKey() : weekKey();
    const clamped = Math.max(0, Math.min(c.goal, value));
    const next = { ...progress, [c.id]: { value: clamped, key: k } };
    save(next);
    maybeBumpStreak(next);
  };

  const toggleCheck = (c: Challenge) => {
    const v = getValue(c);
    setValue(c, v >= c.goal ? 0 : c.goal);
  };

  const inc = (c: Challenge, delta: number) => {
    setValue(c, getValue(c) + delta);
  };

  // Streak: bump when all daily challenges done today
  const maybeBumpStreak = (next: Progress) => {
    const today = todayKey();
    const daily = CHALLENGES.filter((c) => c.period === "daily");
    const allDone = daily.every((c) => {
      const p = next[c.id];
      return p && p.key === today && p.value >= c.goal;
    });
    if (!allDone) return;

    const cur = loadStreak();
    if (cur.lastDay === today) return;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yKey = yesterday.toISOString().slice(0, 10);
    const newCount = cur.lastDay === yKey ? cur.count + 1 : 1;
    const ns = { count: newCount, lastDay: today };
    setStreak(ns);
    try {
      localStorage.setItem(STORAGE_STREAK, JSON.stringify(ns));
    } catch {}
  };

  const resetAll = () => {
    if (!confirm("לאפס את כל ההתקדמות של היום והשבוע?")) return;
    save({});
  };

  const visible = useMemo(
    () => CHALLENGES.filter((c) => filter === "all" || c.period === filter),
    [filter]
  );

  const dailyTotal = CHALLENGES.filter((c) => c.period === "daily").length;
  const dailyDone = CHALLENGES.filter(
    (c) => c.period === "daily" && getValue(c) >= c.goal
  ).length;
  const dailyPct = Math.round((dailyDone / dailyTotal) * 100);

  return (
    <section
      id="challenges"
      className={cn(
        "scroll-mt-24",
        embedded ? "mt-8" : "px-4 py-8 max-w-4xl mx-auto"
      )}
    >
      {/* Header */}
      <div className="text-center mb-5">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-gold text-navy-deep font-bold text-xs tracking-widest shadow-gold mb-3">
          <Trophy className="w-4 h-4" />
          אתגרי חיזוק ומוטיבציה
        </div>
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-gradient-gold mb-2">
          ✦ כל סימון — קומה בבית הקדושה ✦
        </h2>
        <p className="text-sm sm:text-base text-warm-white/80 max-w-xl mx-auto">
          סמני כל תפילה, פרק תהילים וצדקה. בנו רצף יומי, צברו אמנים, ראו את ההתקדמות שלכם.
        </p>
      </div>

      {/* Streak + daily progress */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        <Card className="relative overflow-hidden border-gold/40 bg-gradient-night p-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
              <Flame className="w-6 h-6 text-navy-deep" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-gold tracking-widest uppercase">
                רצף ימים
              </p>
              <p className="font-display text-2xl font-bold text-white">
                {streak.count} <span className="text-sm text-gold/80">ברציפות</span>
              </p>
            </div>
          </div>
        </Card>

        <Card className="relative overflow-hidden border-gold/40 bg-gradient-night p-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
              <CalendarDays className="w-6 h-6 text-navy-deep" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold text-gold tracking-widest uppercase">
                היום
              </p>
              <p className="font-display text-2xl font-bold text-white">
                {dailyDone}/{dailyTotal}
              </p>
              <div className="mt-1 h-1.5 rounded-full bg-black/50 overflow-hidden">
                <div
                  className="h-full bg-gradient-gold transition-all"
                  style={{ width: `${dailyPct}%` }}
                />
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex gap-2">
          {(
            [
              { v: "all", label: "הכל" },
              { v: "daily", label: "יומי" },
              { v: "weekly", label: "שבועי" },
            ] as const
          ).map((o) => (
            <button
              key={o.v}
              onClick={() => setFilter(o.v)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-bold transition-all border",
                filter === o.v
                  ? "bg-gradient-gold text-navy-deep border-gold shadow-gold"
                  : "bg-black/30 text-gold border-gold/40 hover:bg-black/50"
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
        <button
          onClick={resetAll}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs text-warm-white/70 border border-border hover:text-foreground hover:bg-accent transition"
          aria-label="איפוס"
        >
          <RotateCcw className="w-3.5 h-3.5" /> איפוס
        </button>
      </div>

      {/* Challenges grid */}
      <div className="grid sm:grid-cols-2 gap-3">
        {visible.map((c) => {
          const Icon = c.icon;
          const v = getValue(c);
          const isDone = v >= c.goal;
          const pct = Math.round((v / c.goal) * 100);

          return (
            <Card
              key={c.id}
              className={cn(
                "relative overflow-hidden p-4 transition-all",
                isDone
                  ? "border-gold bg-gradient-to-br from-gold/15 via-card to-card shadow-gold"
                  : "border-gold/25 bg-card/80 hover:border-gold/50"
              )}
            >
              <div className="flex items-start gap-3 mb-3">
                <div
                  className={cn(
                    "shrink-0 w-11 h-11 rounded-xl flex items-center justify-center",
                    isDone
                      ? "bg-gradient-gold text-navy-deep"
                      : "bg-black/40 border border-gold/30 text-gold"
                  )}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0 text-right">
                  <div className="flex items-center gap-2 justify-between">
                    <span
                      className={cn(
                        "text-[10px] font-bold px-2 py-0.5 rounded-full",
                        c.period === "daily"
                          ? "bg-gold/15 text-gold border border-gold/30"
                          : "bg-royal-purple/30 text-warm-white border border-gold/30"
                      )}
                    >
                      {c.period === "daily" ? "יומי" : "שבועי"}
                    </span>
                    {isDone && (
                      <span className="text-[10px] font-bold text-gold">
                        {c.reward}
                      </span>
                    )}
                  </div>
                  <h3 className="font-heading font-bold text-base text-foreground mt-1 leading-tight">
                    {c.title}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
                    {c.description}
                  </p>
                </div>
              </div>

              {/* Progress bar for counters */}
              {c.kind === "counter" && (
                <div className="mb-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gold font-bold">
                      {v}/{c.goal}
                    </span>
                    <span className="text-muted-foreground">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-black/40 overflow-hidden">
                    <div
                      className="h-full bg-gradient-gold transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Actions */}
              {c.kind === "check" ? (
                <button
                  onClick={() => toggleCheck(c)}
                  className={cn(
                    "w-full py-2.5 rounded-lg font-bold text-sm transition-all active:scale-95 flex items-center justify-center gap-2",
                    isDone
                      ? "bg-gradient-gold text-navy-deep shadow-gold"
                      : "bg-black/40 text-gold border-2 border-gold/40 hover:bg-black/60"
                  )}
                >
                  {isDone ? (
                    <>
                      <Check className="w-4 h-4" strokeWidth={3} /> בוצע ✦
                    </>
                  ) : (
                    "סמני ביצוע"
                  )}
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => inc(c, -1)}
                    aria-label="פחות"
                    className="w-10 h-10 rounded-lg bg-black/40 border border-gold/30 text-gold hover:bg-black/60 flex items-center justify-center active:scale-90 transition"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => inc(c, 1)}
                    className={cn(
                      "flex-1 py-2.5 rounded-lg font-bold text-sm transition-all active:scale-95 flex items-center justify-center gap-2",
                      isDone
                        ? "bg-gradient-gold text-navy-deep shadow-gold"
                        : "bg-black/40 text-gold border-2 border-gold/40 hover:bg-black/60"
                    )}
                  >
                    <Plus className="w-4 h-4" />
                    {isDone ? "הושלם!" : g("הוסיפי", "הוסף")}
                  </button>
                  <button
                    onClick={() => inc(c, 5)}
                    aria-label={g("הוסיפי 5", "הוסף 5")}
                    className="px-3 h-10 rounded-lg bg-black/40 border border-gold/30 text-gold text-xs font-bold hover:bg-black/60 active:scale-90 transition"
                  >
                    +5
                  </button>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </section>
  );
};

export default StrengthChallenges;
