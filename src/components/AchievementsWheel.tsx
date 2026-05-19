import { useEffect, useMemo, useRef, useState } from "react";
import { Sparkles, Trophy, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface Achievement {
  id: string;
  label: string;
  reward: string;
  source: string;
}

const TOPIC_LABELS: Record<string, { label: string; reward: string }> = {
  halacha: { label: "הלכה יומית", reward: "✦ אור התורה ✦" },
  mussar: { label: "מוסר ומידות", reward: "✦ זיכוך הנפש ✦" },
  emunah: { label: "אמונה וביטחון", reward: "✦ ביטחון בה' ✦" },
  parasha: { label: "מעיון בפרשה", reward: "✦ אור הפרשה ✦" },
};

const CHALLENGE_LABELS: Record<string, { label: string; reward: string; period: "daily" | "weekly"; goal: number }> = {
  "tehillim-daily": { label: "פרק תהילים יומי", reward: "✦ שמירה רוחנית ✦", period: "daily", goal: 1 },
  "modeh-ani": { label: "מודה אני בבוקר", reward: "✦ יום של אור ✦", period: "daily", goal: 1 },
  "shema-night": { label: "קריאת שמע על המיטה", reward: "✦ לילה שמור ✦", period: "daily", goal: 1 },
  "tzedaka-daily": { label: "צדקה יומית", reward: "✦ הצלה ממוות ✦", period: "daily", goal: 1 },
  "chesed-words": { label: "מילה טובה לאדם", reward: "✦ אהבת ישראל ✦", period: "daily", goal: 1 },
  "tehillim-weekly": { label: "20 פרקי תהילים בשבוע", reward: "✦ עטרת מלכות ✦", period: "weekly", goal: 20 },
  "amen-weekly": { label: "100 אמנים בשבוע", reward: "✦ ברכה גדולה ✦", period: "weekly", goal: 100 },
  "torah-weekly": { label: "5 שיעורי תורה בשבוע", reward: "✦ אור התורה ✦", period: "weekly", goal: 5 },
};

const COMPANION_LABELS: Record<string, { label: string; reward: string }> = {
  morning: { label: "פתיחת היום במודה אני", reward: "✦ יום של ברכה ✦" },
  midday: { label: "תפילת מנחה", reward: "✦ עצירה קדושה ✦" },
  evening: { label: "תפילת ערבית", reward: "✦ הודיה ✦" },
  night: { label: "קריאת שמע על המיטה", reward: "✦ שינה שמורה ✦" },
};

const todayKey = () => new Date().toISOString().slice(0, 10);
const weekKey = () => {
  const d = new Date();
  const day = d.getDay();
  d.setDate(d.getDate() - day);
  return d.toISOString().slice(0, 10);
};

const collectAchievements = (): Achievement[] => {
  const items: Achievement[] = [];

  // Daily Learning
  try {
    const raw = localStorage.getItem("daily_learning_done_v1");
    if (raw) {
      const obj: Record<string, boolean> = JSON.parse(raw);
      for (const [key, val] of Object.entries(obj)) {
        if (!val) continue;
        const topic = key.split("_")[1];
        const info = TOPIC_LABELS[topic];
        if (info) items.push({ id: `learn-${key}`, label: info.label, reward: info.reward, source: "לימוד יומי" });
      }
    }
  } catch {}

  // Strength challenges
  try {
    const raw = localStorage.getItem("strength_challenges_progress_v1");
    if (raw) {
      const obj: Record<string, { value: number; key: string }> = JSON.parse(raw);
      for (const [id, p] of Object.entries(obj)) {
        const info = CHALLENGE_LABELS[id];
        if (!info) continue;
        const expectedKey = info.period === "daily" ? todayKey() : weekKey();
        if (p.key === expectedKey && p.value >= info.goal) {
          items.push({ id: `ch-${id}`, label: info.label, reward: info.reward, source: "אתגר חיזוק" });
        }
      }
    }
  } catch {}

  // Daily companion (today)
  try {
    const raw = localStorage.getItem(`daily_companion_${todayKey()}`);
    if (raw) {
      const obj: Record<string, boolean> = JSON.parse(raw);
      for (const [id, val] of Object.entries(obj)) {
        if (!val) continue;
        const info = COMPANION_LABELS[id];
        if (info) items.push({ id: `comp-${id}`, label: info.label, reward: info.reward, source: "מלווה יומי" });
      }
    }
  } catch {}

  return items;
};

const SLICE_COLORS = ["hsl(var(--gold))", "hsl(var(--sapphire))"];

const AchievementsWheel = () => {
  const [items, setItems] = useState<Achievement[]>([]);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<Achievement | null>(null);
  const wheelRef = useRef<HTMLDivElement>(null);

  const refresh = () => setItems(collectAchievements());

  useEffect(() => {
    refresh();
    const onStorage = () => refresh();
    window.addEventListener("storage", onStorage);
    const id = window.setInterval(refresh, 4000);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.clearInterval(id);
    };
  }, []);

  // Cap visible slices for readability
  const display = useMemo(() => items.slice(-12), [items]);
  const n = display.length;

  const spin = () => {
    if (spinning || n === 0) return;
    setSpinning(true);
    setWinner(null);
    const sliceAngle = 360 / n;
    const winnerIdx = Math.floor(Math.random() * n);
    // pointer is at top (12 o'clock). After rotation R, slice i center sits at: -90 + R + (i*sliceAngle + sliceAngle/2)
    // We want that == -90 (mod 360) → R = -i*sliceAngle - sliceAngle/2 (mod 360)
    const target = -winnerIdx * sliceAngle - sliceAngle / 2;
    const fullSpins = 6;
    const newRotation = rotation + fullSpins * 360 + (target - (rotation % 360));
    setRotation(newRotation);
    window.setTimeout(() => {
      setWinner(display[winnerIdx]);
      setSpinning(false);
    }, 4200);
  };

  // SVG wheel slices
  const radius = 140;
  const cx = 150;
  const cy = 150;
  const slices = useMemo(() => {
    if (n === 0) return [];
    const sliceAngle = (2 * Math.PI) / n;
    return display.map((item, i) => {
      const start = -Math.PI / 2 + i * sliceAngle;
      const end = start + sliceAngle;
      const x1 = cx + radius * Math.cos(start);
      const y1 = cy + radius * Math.sin(start);
      const x2 = cx + radius * Math.cos(end);
      const y2 = cy + radius * Math.sin(end);
      const large = sliceAngle > Math.PI ? 1 : 0;
      const d = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2} Z`;
      // Text position
      const midAngle = start + sliceAngle / 2;
      const tr = radius * 0.62;
      const tx = cx + tr * Math.cos(midAngle);
      const ty = cy + tr * Math.sin(midAngle);
      const deg = (midAngle * 180) / Math.PI;
      // Keep text readable (flip when on bottom half)
      const flip = deg > 90 || deg < -90 ? 180 : 0;
      return {
        d,
        color: SLICE_COLORS[i % 2],
        textColor: i % 2 === 0 ? "hsl(var(--navy-deep))" : "hsl(var(--gold-light))",
        tx,
        ty,
        rot: deg + flip,
        label: item.label.length > 18 ? item.label.slice(0, 17) + "…" : item.label,
      };
    });
  }, [display, n]);

  return (
    <section id="wheel" className="px-4 py-12 max-w-3xl mx-auto scroll-mt-24">
      <Card className="relative border-0 shadow-gold-lg bg-gradient-parchment overflow-hidden">
        <div className="absolute inset-0 rounded-lg border border-gold/40 pointer-events-none" />
        <div className="absolute inset-[4px] rounded-lg border border-sapphire/30 pointer-events-none" />
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-72 bg-gold/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 right-0 w-72 h-72 bg-sapphire/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative p-6 sm:p-8">
          <div className="text-center mb-6">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Trophy className="w-5 h-5 text-gold" />
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-gradient-gold">
                גלגל הברכות שלך
              </h2>
              <Trophy className="w-5 h-5 text-gold" />
            </div>
            <p className="text-sm text-warm-white/85 max-w-md mx-auto">
              כל הישג שסימנת היום נכנס לגלגל. סובבי — וקבלי <strong className="text-gold">ברכה רוחנית אישית</strong> ליום שלך 🙏
            </p>
            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-gold/40 bg-black/40 text-[11px] text-warm-white/80">
              <Sparkles className="w-3 h-3 text-gold" />
              הפרס הוא ברכה / סגולה רוחנית — לא פרס פיזי
            </div>
          </div>

          {n === 0 ? (
            <div className="text-center py-12">
              <Sparkles className="w-10 h-10 text-gold/60 mx-auto mb-3" />
              <p className="text-foreground/80 font-semibold">
                עדיין לא סימנת הישגים היום
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                סמני אתגרים, לימוד יומי או תפילות — והם יופיעו כאן
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-6">
              <div className="relative">
                {/* Pointer at top */}
                <div className="absolute left-1/2 -translate-x-1/2 -top-2 z-20 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
                  <svg width="36" height="28" viewBox="0 0 36 28">
                    <polygon
                      points="18,28 4,2 32,2"
                      fill="hsl(var(--gold))"
                      stroke="hsl(var(--navy-deep))"
                      strokeWidth="2"
                    />
                  </svg>
                </div>

                {/* Outer ring */}
                <div className="rounded-full p-2 bg-gradient-gold shadow-gold-lg">
                  <div
                    ref={wheelRef}
                    className="rounded-full bg-navy-deep"
                    style={{
                      transform: `rotate(${rotation}deg)`,
                      transition: spinning
                        ? "transform 4s cubic-bezier(0.17, 0.67, 0.16, 1)"
                        : "none",
                    }}
                  >
                    <svg width="300" height="300" viewBox="0 0 300 300">
                      {slices.map((s, i) => (
                        <g key={i}>
                          <path d={s.d} fill={s.color} stroke="hsl(var(--navy-deep))" strokeWidth="2" />
                          <text
                            x={s.tx}
                            y={s.ty}
                            fontSize="11"
                            fontWeight="700"
                            textAnchor="middle"
                            dominantBaseline="middle"
                            transform={`rotate(${s.rot} ${s.tx} ${s.ty})`}
                            fill={s.textColor}
                            style={{ fontFamily: "inherit" }}
                          >
                            {s.label}
                          </text>
                        </g>
                      ))}
                      {/* Center hub */}
                      <circle cx={cx} cy={cy} r="22" fill="hsl(var(--navy-deep))" stroke="hsl(var(--gold))" strokeWidth="3" />
                      <text x={cx} y={cy + 5} fontSize="18" textAnchor="middle" fill="hsl(var(--gold))">
                        ✦
                      </text>
                    </svg>
                  </div>
                </div>
              </div>

              <Button
                onClick={spin}
                disabled={spinning}
                className="bg-gradient-sapphire-gold text-navy-deep font-bold px-8 py-6 text-lg shadow-gold-lg hover:scale-105 transition-transform disabled:opacity-70"
              >
                <RefreshCw className={`w-5 h-5 ml-2 ${spinning ? "animate-spin" : ""}`} />
                {spinning ? "מסתובב..." : "סובבי את הגלגל"}
              </Button>

              {winner && !spinning && (
                <div className="w-full max-w-md rounded-xl border border-gold/40 bg-gradient-to-br from-navy-deep to-card p-5 text-center shadow-gold-lg animate-fade-in">
                  <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">
                    בזכות ההישג
                  </p>
                  <p className="font-display text-2xl font-bold text-gradient-gold mb-1">
                    {winner.label}
                  </p>
                  <p className="text-xs text-foreground/60 mb-3">{winner.source}</p>
                  <p className="text-[11px] uppercase tracking-widest text-gold/80 mb-2">
                    הברכה שלך להיום
                  </p>
                  <div className="inline-block rounded-full bg-gradient-sapphire-gold px-4 py-1.5 text-sm font-bold text-navy-deep shadow-sapphire">
                    {winner.reward}
                  </div>
                  <p className="text-[11px] text-warm-white/70 mt-3 leading-relaxed">
                    קחי את הברכה איתך ליום — אמרי אותה בלב, ותני לה ללוות אותך ✨
                  </p>
                </div>
              )}

              <p className="text-xs text-muted-foreground">
                {n} הישגים על הגלגל
              </p>
            </div>
          )}
        </div>
      </Card>
    </section>
  );
};

export default AchievementsWheel;
