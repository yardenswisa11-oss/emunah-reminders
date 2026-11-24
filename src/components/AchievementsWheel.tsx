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

// 9 gem positions: 5 on spike-tip balls, 4 inset on the band
// SVG viewBox 360x260
const GEM_POSITIONS: { x: number; y: number; size: number; spike?: boolean }[] = [
  { x: 45, y: 60, size: 9, spike: true },     // far-left spike ball
  { x: 95, y: 180, size: 9 },                  // band gem 1
  { x: 110, y: 42, size: 10, spike: true },   // left spike ball
  { x: 140, y: 180, size: 9 },                 // band gem 2
  { x: 180, y: 22, size: 13, spike: true },   // center spike ball (largest)
  { x: 220, y: 180, size: 9 },                 // band gem 3
  { x: 250, y: 42, size: 10, spike: true },   // right spike ball
  { x: 265, y: 180, size: 9 },                 // band gem 4
  { x: 315, y: 60, size: 9, spike: true },    // far-right spike ball
];

const AchievementsWheel = () => {
  const [items, setItems] = useState<Achievement[]>([]);
  const [highlightIdx, setHighlightIdx] = useState<number | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<Achievement | null>(null);
  const spinTimerRef = useRef<number | null>(null);

  const refresh = () => setItems(collectAchievements());

  useEffect(() => {
    refresh();
    const onStorage = () => refresh();
    window.addEventListener("storage", onStorage);
    const id = window.setInterval(refresh, 4000);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.clearInterval(id);
      if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
    };
  }, []);

  // Map up to 9 achievements to gem positions
  const display = useMemo(() => items.slice(-9), [items]);
  const n = display.length;

  const spin = () => {
    if (spinning || n === 0) return;
    setSpinning(true);
    setWinner(null);
    setHighlightIdx(null);

    const winnerIdx = Math.floor(Math.random() * n);
    // Animate highlight cycling: start fast, slow down
    let step = 0;
    const totalSteps = 28 + winnerIdx; // ensures it lands on winner
    const tick = () => {
      const i = step % n;
      setHighlightIdx(i);
      step++;
      if (step >= totalSteps && i === winnerIdx) {
        setSpinning(false);
        setWinner(display[winnerIdx]);
        return;
      }
      // ease-out delay
      const progress = step / totalSteps;
      const delay = 80 + Math.pow(progress, 3) * 380;
      spinTimerRef.current = window.setTimeout(tick, delay);
    };
    tick();
  };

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
                כתר הברכות שלך
              </h2>
              <Trophy className="w-5 h-5 text-gold" />
            </div>
            <p className="text-sm text-warm-white/85 max-w-md mx-auto">
              כל הישג שסימנת היום משובץ כיהלום בכתר. הניחי על הראש — וקבלי{" "}
              <strong className="text-gold">ברכה רוחנית אישית</strong> ליום שלך 🙏
            </p>
            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-gold/40 bg-black/40 text-[11px] text-warm-white/80">
              <Sparkles className="w-3 h-3 text-gold" />
              הפרס הוא ברכה / סגולה רוחנית — לא פרס פיזי
            </div>
          </div>

          {n === 0 ? (
            <div className="text-center py-12">
              <Sparkles className="w-10 h-10 text-gold/60 mx-auto mb-3" />
              <p className="text-foreground/80 font-semibold">עדיין לא סימנת הישגים היום</p>
              <p className="text-sm text-muted-foreground mt-1">
                סמני אתגרים, לימוד יומי או תפילות — וישובצו ככתר
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-6">
              <CrownSVG display={display} highlightIdx={highlightIdx} winnerIdx={winner ? display.indexOf(winner) : null} />

              <Button
                onClick={spin}
                disabled={spinning}
                className="bg-gradient-sapphire-gold text-navy-deep font-bold px-8 py-6 text-lg shadow-gold-lg hover:scale-105 transition-transform disabled:opacity-70"
              >
                <RefreshCw className={`w-5 h-5 ml-2 ${spinning ? "animate-spin" : ""}`} />
                {spinning ? "הכתר נדלק..." : "הניחי את הכתר"}
              </Button>

              {winner && !spinning && (
                <div className="w-full max-w-md rounded-xl border border-gold/40 bg-gradient-to-br from-navy-deep to-card p-5 text-center shadow-gold-lg animate-fade-in">
                  <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">בזכות ההישג</p>
                  <p className="font-display text-2xl font-bold text-gradient-gold mb-1">{winner.label}</p>
                  <p className="text-xs text-foreground/60 mb-3">{winner.source}</p>
                  <p className="text-[11px] uppercase tracking-widest text-gold/80 mb-2">הברכה שלך להיום</p>
                  <div className="inline-block rounded-full bg-gradient-sapphire-gold px-4 py-1.5 text-sm font-bold text-navy-deep shadow-sapphire">
                    {winner.reward}
                  </div>
                  <p className="text-[11px] text-warm-white/70 mt-3 leading-relaxed">
                    קחי את הברכה איתך ליום — אמרי אותה בלב, ותני לה ללוות אותך ✨
                  </p>
                </div>
              )}

              <p className="text-xs text-muted-foreground">{n} יהלומים בכתר</p>
            </div>
          )}
        </div>
      </Card>
    </section>
  );
};

interface CrownProps {
  display: Achievement[];
  highlightIdx: number | null;
  winnerIdx: number | null;
}

const CrownSVG = ({ display, highlightIdx, winnerIdx }: CrownProps) => {
  // Spike tip ball centers — these match GEM_POSITIONS spike entries
  const spikeTips = [
    { x: 45, y: 60, ball: 11 },
    { x: 110, y: 42, ball: 12 },
    { x: 180, y: 22, ball: 16 },
    { x: 250, y: 42, ball: 12 },
    { x: 315, y: 60, ball: 11 },
  ];

  // Crown body: smooth scalloped silhouette dipping between spikes, sitting on band top y=150
  // Uses quadratic curves between spike tips for a classic royal crown shape
  const crownPath = `
    M 30 155
    L 30 150
    Q 30 95 ${spikeTips[0].x} ${spikeTips[0].y}
    Q ${(spikeTips[0].x + spikeTips[1].x) / 2} 145 ${spikeTips[1].x} ${spikeTips[1].y}
    Q ${(spikeTips[1].x + spikeTips[2].x) / 2} 150 ${spikeTips[2].x} ${spikeTips[2].y}
    Q ${(spikeTips[2].x + spikeTips[3].x) / 2} 150 ${spikeTips[3].x} ${spikeTips[3].y}
    Q ${(spikeTips[3].x + spikeTips[4].x) / 2} 145 ${spikeTips[4].x} ${spikeTips[4].y}
    Q 330 95 330 150
    L 330 155
    Z
  `;

  // Wide ornate band
  const bandPath = `M 25 150 L 335 150 L 335 215 Q 335 225 325 225 L 35 225 Q 25 225 25 215 Z`;

  return (
    <div className="relative">
      <svg width="360" height="260" viewBox="0 0 360 260" className="drop-shadow-[0_10px_24px_rgba(0,0,0,0.5)]">
        <defs>
          <linearGradient id="crownGold" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="hsl(var(--gold-light))" />
            <stop offset="45%" stopColor="hsl(var(--gold))" />
            <stop offset="100%" stopColor="#6d4a14" />
          </linearGradient>
          <linearGradient id="bandGold" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="hsl(var(--gold-light))" />
            <stop offset="50%" stopColor="hsl(var(--gold))" />
            <stop offset="100%" stopColor="#5a3c10" />
          </linearGradient>
          <linearGradient id="ballGold" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fff2c0" />
            <stop offset="50%" stopColor="hsl(var(--gold))" />
            <stop offset="100%" stopColor="#6d4a14" />
          </linearGradient>
          <radialGradient id="gemRuby" cx="35%" cy="35%">
            <stop offset="0%" stopColor="#ffd0d0" />
            <stop offset="50%" stopColor="#e94560" />
            <stop offset="100%" stopColor="#7a1a2a" />
          </radialGradient>
          <radialGradient id="gemSapphire" cx="35%" cy="35%">
            <stop offset="0%" stopColor="#cce0ff" />
            <stop offset="50%" stopColor="hsl(var(--sapphire))" />
            <stop offset="100%" stopColor="#1a2d5a" />
          </radialGradient>
          <radialGradient id="gemEmerald" cx="35%" cy="35%">
            <stop offset="0%" stopColor="#d0ffd9" />
            <stop offset="50%" stopColor="#2dd47b" />
            <stop offset="100%" stopColor="#0d4d2a" />
          </radialGradient>
          <filter id="gemGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="blur-sm" />
            <feMerge>
              <feMergeNode in="blur-sm" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Crown body (scalloped spikes) */}
        <path d={crownPath} fill="url(#crownGold)" stroke="#4a3208" strokeWidth="2.5" strokeLinejoin="round" />

        {/* Decorative ball at the base of each spike where it meets the band */}
        {spikeTips.map((t, i) => (
          <circle key={`base-${i}`} cx={t.x} cy={150} r={5} fill="url(#ballGold)" stroke="#4a3208" strokeWidth="1" />
        ))}

        {/* Ornament balls at spike tips (the gems sit ON these) */}
        {spikeTips.map((t, i) => (
          <circle key={`tip-${i}`} cx={t.x} cy={t.y} r={t.ball} fill="url(#ballGold)" stroke="#4a3208" strokeWidth="1.5" />
        ))}

        {/* Cross/star on top of center spike — classic crown topper */}
        <g transform={`translate(${spikeTips[2].x}, ${spikeTips[2].y - spikeTips[2].ball - 8})`}>
          <path d="M 0 -10 L 2 -2 L 10 0 L 2 2 L 0 10 L -2 2 L -10 0 L -2 -2 Z" fill="url(#ballGold)" stroke="#4a3208" strokeWidth="1" />
        </g>

        {/* Band */}
        <path d={bandPath} fill="url(#bandGold)" stroke="#4a3208" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Band top & bottom rims */}
        <path d="M 25 158 L 335 158" stroke="#fff2c0" strokeWidth="2" opacity="0.7" />
        <path d="M 30 218 L 330 218" stroke="#fff2c0" strokeWidth="1.5" opacity="0.5" />
        {/* Band decorative dashed line */}
        <path d="M 40 200 L 320 200" stroke="#4a3208" strokeWidth="1" strokeDasharray="2 4" opacity="0.6" />

        {/* Diamond-shaped accents between band gems */}
        {[70, 117, 162, 200, 245, 290].map((cx, i) => (
          <path
            key={`acc-${i}`}
            d={`M ${cx} 175 L ${cx + 5} 180 L ${cx} 185 L ${cx - 5} 180 Z`}
            fill="#4a3208"
            opacity="0.45"
          />
        ))}

        {/* Gems */}
        {GEM_POSITIONS.map((pos, i) => {
          const hasItem = i < display.length;
          const isHighlight = highlightIdx === i;
          const isWinner = winnerIdx === i;
          const gradients = ["url(#gemRuby)", "url(#gemSapphire)", "url(#gemEmerald)"];
          const fill = hasItem ? gradients[i % 3] : "#2d1f08";
          const r = pos.size;
          return (
            <g key={i} filter={isHighlight || isWinner ? "url(#gemGlow)" : undefined}>
              {(isHighlight || isWinner) && (
                <circle cx={pos.x} cy={pos.y} r={r + 6} fill="none" stroke="hsl(var(--gold-light))" strokeWidth="2" opacity="0.9">
                  <animate attributeName="r" values={`${r + 4};${r + 9};${r + 4}`} dur="0.8s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="1;0.4;1" dur="0.8s" repeatCount="indefinite" />
                </circle>
              )}
              <circle cx={pos.x} cy={pos.y} r={r} fill={fill} stroke="#2d1f08" strokeWidth="1.5" />
              {hasItem && (
                <circle cx={pos.x - r * 0.3} cy={pos.y - r * 0.3} r={r * 0.3} fill="white" opacity="0.65" />
              )}
            </g>
          );
        })}
      </svg>

      {/* Active label below */}
      <div className="h-8 mt-1 text-center">
        {highlightIdx !== null && display[highlightIdx] && (
          <span className="inline-block px-3 py-1 rounded-full bg-navy-deep/80 border border-gold/40 text-xs text-gold font-bold animate-fade-in">
            {display[highlightIdx].label}
          </span>
        )}
      </div>
    </div>
  );
};

export default AchievementsWheel;
