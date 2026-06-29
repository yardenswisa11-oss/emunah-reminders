import { useMemo, useState } from "react";
import { Sparkles, Instagram, Bell, ChevronDown, ChevronUp } from "lucide-react";
import { getDailyTzaddikStory, THEME_META } from "@/lib/tzaddikStories";

const INSTAGRAM_URL = "https://www.instagram.com/b.emuna.shlema";
const INSTAGRAM_HANDLE = "b.emuna.shlema";

const DailyStrengtheningBanner = () => {
const story = useMemo(() => getDailyTzaddikStory(), []);
  const themeMeta = THEME_META[story.theme];
  const [open, setOpen] = useState(false);

  return (
    <section
      id="daily-strengthening"
      className="px-4 py-6 scroll-mt-24"
      aria-labelledby="daily-strengthening-title"
    >
      <div className="container max-w-3xl mx-auto">
        <div className="relative overflow-hidden rounded-3xl border-2 border-primary/40 bg-gradient-to-br from-primary/15 via-card to-primary/5 shadow-gold-lg">
          {/* Glow */}
          <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-primary/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-primary/20 blur-3xl" />

          <div className="relative p-6 sm:p-8">
            <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-primary bg-primary/15 px-3 py-1 rounded-full">
                <Sparkles className="w-3.5 h-3.5" />
                {themeMeta.emoji} {themeMeta.label} • היום
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-foreground/70 bg-background/60 border border-primary/30 px-3 py-1 rounded-full">
                <Bell className="w-3.5 h-3.5 text-primary" />
                התראה כל בוקר ב-08:30
              </span>
            </div>

            <h2
              id="daily-strengthening-title"
              className="text-2xl sm:text-3xl font-heading font-bold text-foreground mb-2 leading-tight"
            >
              ✨ סיפור הצדיק להיום
            </h2>
            <h3 className="text-lg sm:text-xl font-heading font-semibold text-primary mb-3">
              {story.title}
            </h3>

            <p
              className={`text-foreground/90 leading-relaxed text-sm sm:text-base whitespace-pre-line ${
                open ? "" : "line-clamp-4"
              }`}
            >
              {story.text}
            </p>

            {open && (
              <div className="mt-4 rounded-2xl bg-primary/10 border border-primary/30 px-4 py-3 text-foreground font-semibold text-sm sm:text-base">
                💫 {story.lesson}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 text-sm font-bold px-4 py-2 rounded-full bg-gradient-gold text-navy-deep shadow-gold hover:shadow-gold-lg transition"
              >
                {open ? (
                  <>
                    <ChevronUp className="w-4 h-4" />
                    סגרי
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-4 h-4" />
                    קראי את הסיפור המלא
                  </>
                )}
              </button>

              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-bold px-4 py-2 rounded-full bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] text-warm-white shadow-md hover:shadow-lg hover:scale-[1.02] transition"
                aria-label={`עקבי באינסטגרם — חיזוקים יומיים @${INSTAGRAM_HANDLE}`}
              >
                <Instagram className="w-4 h-4" />
                עקבו באינסטגרם לחיזוקים יומיים
              </a>
            </div>

            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-block text-xs text-muted-foreground hover:text-primary transition"
            >
              @{INSTAGRAM_HANDLE} ←
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default DailyStrengtheningBanner;
