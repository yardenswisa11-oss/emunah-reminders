import { Bell, Sparkles } from "lucide-react";

/**
 * באנר שמדגים את "הלב של האפליקציה" — התזכורות.
 * מציג מוקאפ של מסך התראות עם דוגמאות חיות של תזכורות שהמשתמש יקבל.
 */
const SAMPLE_NOTIFICATIONS = [
  {
    time: "22:36",
    title: "קריאת שמע על המיטה",
    body: "🛏️ רגע לפני שאת נרדמת — קריאת שמע על המיטה...",
  },
  {
    time: "16:42",
    title: "תפילת מנחה",
    body: "🌤️ עצרי רגע באמצע היום — תפילת מנחה ממש עכשיו...",
  },
  {
    time: "07:15",
    title: "ברכות השחר",
    body: "☀️ בוקר טוב! רגע של הודיה לפני שמתחילים את היום...",
  },
];

const RemindersHighlightBanner = () => {
  const scrollToReminders = () => {
    const el = document.getElementById("reminders");
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.pageYOffset - 90;
    window.scrollTo({ top, behavior: "smooth" });
  };

  return (
    <section
      dir="rtl"
      className="relative mx-3 my-6 overflow-hidden rounded-3xl border border-primary/30 bg-gradient-to-br from-primary/15 via-background to-accent/10 p-5 shadow-lg"
    >
      {/* קישוט רקע */}
      <div className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-12 -right-8 h-40 w-40 rounded-full bg-accent/20 blur-3xl" />

      <div className="relative">
        {/* כותרת */}
        <div className="mb-4 flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/20 text-primary">
            <Bell className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div className="flex-1">
            <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary">
              <Sparkles className="h-3 w-3" />
              <span>הלב של האפליקציה</span>
            </div>
            <h2 className="text-xl font-extrabold leading-tight text-foreground">
              תזכורות שמלוות אותך לאורך כל היום
            </h2>
            <p className="mt-1 text-[13px] leading-snug text-muted-foreground">
              כל תפילה, כל ברכה, כל רגע של חיזוק — ישר לנעילת המסך שלך.
            </p>
          </div>
        </div>

        {/* מוקאפ מסך התראות */}
        <div className="relative rounded-2xl bg-gradient-to-b from-slate-900 to-slate-950 p-3 shadow-inner ring-1 ring-white/10">
          {/* פס עליון של הטלפון */}
          <div className="mb-2 flex items-center justify-between px-2 text-[10px] font-medium text-slate-300">
            <span>22:36</span>
            <span className="text-slate-400">באמונה שלמה</span>
          </div>

          <div className="space-y-2">
            {SAMPLE_NOTIFICATIONS.map((n, i) => (
              <div
                key={i}
                className="flex items-start gap-2.5 rounded-2xl bg-white/[0.08] p-2.5 backdrop-blur-xs ring-1 ring-white/10"
                style={{
                  animation: `fadeSlideIn 0.5s ease-out ${i * 0.15}s both`,
                }}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-[10px] font-bold text-amber-950 shadow-md">
                  👑
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[12px] font-bold text-white">
                      {n.title}
                    </span>
                    <span className="shrink-0 text-[10px] text-slate-400">
                      {n.time}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-300">
                    {n.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* קריאה לפעולה */}
        <button
          onClick={scrollToReminders}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-md transition-all active:scale-[0.98]"
        >
          <Bell className="h-4 w-4" />
          הגדירי את התזכורות שלך
        </button>
      </div>

      <style>{`
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </section>
  );
};

export default RemindersHighlightBanner;
