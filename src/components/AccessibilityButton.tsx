import { useEffect, useState } from "react";
import { Accessibility, X, RotateCcw, Type, Minus, Plus, Link2, Contrast, Underline, Pause } from "lucide-react";
import { Link } from "react-router-dom";

type Settings = {
  fontScale: number; // 100, 110, 120, 130, 150
  contrast: "none" | "high" | "inverted";
  highlightLinks: boolean;
  underlineLinks: boolean;
  readableFont: boolean;
  pauseAnimations: boolean;
  bigCursor: boolean;
};

const DEFAULTS: Settings = {
  fontScale: 100,
  contrast: "none",
  highlightLinks: false,
  underlineLinks: false,
  readableFont: false,
  pauseAnimations: false,
  bigCursor: false,
};

const STORAGE_KEY = "a11y-settings-v1";

const applySettings = (s: Settings) => {
  const root = document.documentElement;
  root.style.setProperty("font-size", `${s.fontScale}%`);
  root.classList.toggle("a11y-contrast-high", s.contrast === "high");
  root.classList.toggle("a11y-contrast-inverted", s.contrast === "inverted");
  root.classList.toggle("a11y-highlight-links", s.highlightLinks);
  root.classList.toggle("a11y-underline-links", s.underlineLinks);
  root.classList.toggle("a11y-readable-font", s.readableFont);
  root.classList.toggle("a11y-pause-animations", s.pauseAnimations);
  root.classList.toggle("a11y-big-cursor", s.bigCursor);
};

const AccessibilityButton = () => {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULTS);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = { ...DEFAULTS, ...JSON.parse(raw) } as Settings;
        setSettings(parsed);
        applySettings(parsed);
      }
    } catch {}
  }, []);

  const update = (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    applySettings(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  const reset = () => {
    setSettings(DEFAULTS);
    applySettings(DEFAULTS);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  const scales = [100, 110, 120, 130, 150];
  const incFont = () => {
    const i = scales.indexOf(settings.fontScale);
    update({ fontScale: scales[Math.min(scales.length - 1, i + 1)] });
  };
  const decFont = () => {
    const i = scales.indexOf(settings.fontScale);
    update({ fontScale: scales[Math.max(0, i - 1)] });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="פתיחת תפריט נגישות"
        aria-expanded={open}
        className="fixed bottom-4 left-4 z-[60] flex h-14 w-14 items-center justify-center rounded-full bg-sapphire text-warm-white shadow-elegant ring-2 ring-sapphire-light/50 hover:bg-sapphire-light hover:scale-105 transition-transform"
      >
        <Accessibility className="h-7 w-7" aria-hidden="true" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[70] flex"
          role="dialog"
          aria-modal="true"
          aria-label="תפריט נגישות"
        >
          <button
            type="button"
            aria-label="סגירת תפריט נגישות"
            className="absolute inset-0 bg-black/60"
            onClick={() => setOpen(false)}
          />
          <aside className="relative ml-auto h-full w-full max-w-sm overflow-y-auto bg-background text-foreground shadow-elegant border-l border-gold/30">
            <div className="sticky top-0 flex items-center justify-between bg-secondary text-warm-white px-4 py-3 border-b border-gold/30">
              <h2 className="font-heading text-lg font-bold text-gold flex items-center gap-2">
                <Accessibility className="h-5 w-5" aria-hidden="true" />
                תפריט נגישות
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="סגור"
                className="rounded-md p-1 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 space-y-5">
              <section>
                <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                  <Type className="h-4 w-4" aria-hidden="true" /> גודל טקסט ({settings.fontScale}%)
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={decFont}
                    aria-label="הקטן טקסט"
                    className="flex-1 rounded-md border border-input bg-card py-2 hover:bg-accent flex items-center justify-center"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={incFont}
                    aria-label="הגדל טקסט"
                    className="flex-1 rounded-md border border-input bg-card py-2 hover:bg-accent flex items-center justify-center"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </section>

              <section>
                <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                  <Contrast className="h-4 w-4" aria-hidden="true" /> ניגודיות
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { v: "none", label: "רגיל" },
                    { v: "high", label: "גבוהה" },
                    { v: "inverted", label: "הפוכה" },
                  ] as const).map((opt) => (
                    <button
                      key={opt.v}
                      type="button"
                      onClick={() => update({ contrast: opt.v })}
                      aria-pressed={settings.contrast === opt.v}
                      className={`rounded-md border py-2 text-sm ${
                        settings.contrast === opt.v
                          ? "border-gold bg-gold/20 text-foreground"
                          : "border-input bg-card hover:bg-accent"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="text-sm font-semibold mb-1">אפשרויות נוספות</h3>

                {[
                  { key: "highlightLinks", label: "הדגשת קישורים", icon: Link2 },
                  { key: "underlineLinks", label: "קו תחתון לקישורים", icon: Underline },
                  { key: "readableFont", label: "גופן קריא", icon: Type },
                  { key: "pauseAnimations", label: "עצירת אנימציות", icon: Pause },
                  { key: "bigCursor", label: "סמן עכבר גדול", icon: Accessibility },
                ].map(({ key, label, icon: Icon }) => {
                  const active = settings[key as keyof Settings] as boolean;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => update({ [key]: !active } as Partial<Settings>)}
                      aria-pressed={active}
                      className={`w-full flex items-center justify-between rounded-md border px-3 py-2 text-sm ${
                        active
                          ? "border-gold bg-gold/20"
                          : "border-input bg-card hover:bg-accent"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        {label}
                      </span>
                      <span className={`text-xs ${active ? "text-gold" : "text-muted-foreground"}`}>
                        {active ? "פעיל" : "כבוי"}
                      </span>
                    </button>
                  );
                })}
              </section>

              <section className="pt-2 border-t border-border space-y-2">
                <button
                  type="button"
                  onClick={reset}
                  className="w-full flex items-center justify-center gap-2 rounded-md border border-input bg-card py-2 text-sm hover:bg-accent"
                >
                  <RotateCcw className="h-4 w-4" /> איפוס הגדרות
                </button>
                <Link
                  to="/accessibility"
                  onClick={() => setOpen(false)}
                  className="block text-center text-sm text-gold hover:underline"
                >
                  הצהרת נגישות מלאה
                </Link>
              </section>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};

export default AccessibilityButton;
