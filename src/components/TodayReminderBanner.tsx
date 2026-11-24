import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/router-compat";
import { Bell, Sparkles, Clock, ArrowLeft } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useGender } from "@/hooks/useGender";
import { supabase } from "@/integrations/supabase/client";
import { useBrowserReminders } from "@/hooks/useBrowserReminders";

// Same schedule as the hook — kept here for display
const SCHEDULE: Record<string, { hour: number; minute: number; icon: string }> = {
  "תיקון חצות": { hour: 0, minute: 0, icon: "🕛" },
  "קריאת שמע בזמן": { hour: 8, minute: 0, icon: "🌅" },
  "פרשת השבוע": { hour: 10, minute: 0, icon: "📜" },
  "ברכת המזון": { hour: 13, minute: 0, icon: "🍞" },
  "תפילת מנחה": { hour: 14, minute: 30, icon: "🌤️" },
  "סעודה שלישית": { hour: 16, minute: 0, icon: "🥖" },
  "הדלקת נרות שבת": { hour: 17, minute: 30, icon: "🕯️" },
  "תפילת ערבית": { hour: 20, minute: 0, icon: "🌙" },
  "הבדלה": { hour: 20, minute: 30, icon: "🍷" },
};

const pad = (n: number) => n.toString().padStart(2, "0");

const TodayReminderBanner = () => {
  const { user } = useAuth();
  const { g } = useGender();
  const { permission } = useBrowserReminders();
  const [activeTitles, setActiveTitles] = useState<string[]>([]);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!user) {
      setActiveTitles([]);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("reminders")
        .select("title")
        .eq("user_id", user.id);
      if (!cancelled && data) setActiveTitles(data.map((r) => r.title));
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const next = useMemo(() => {
    const currentMin = now.getHours() * 60 + now.getMinutes();
    const candidates = activeTitles
      .map((t) => ({ title: t, sched: SCHEDULE[t] }))
      .filter((x) => x.sched);

    if (candidates.length === 0) return null;

    // First find one later today
    const later = candidates
      .map((c) => ({ ...c, mins: c.sched.hour * 60 + c.sched.minute }))
      .filter((c) => c.mins >= currentMin)
      .sort((a, b) => a.mins - b.mins)[0];

    if (later) return { ...later, isTomorrow: false };

    // Otherwise the earliest of tomorrow
    const tomorrow = candidates
      .map((c) => ({ ...c, mins: c.sched.hour * 60 + c.sched.minute }))
      .sort((a, b) => a.mins - b.mins)[0];
    return { ...tomorrow, isTomorrow: true };
  }, [activeTitles, now]);

  const scrollToReminders = () => {
    document.getElementById("reminders")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Logged out → invite to register
  if (!user) {
    return (
      <section className="px-4 pt-6 pb-2">
        <div className="container max-w-4xl mx-auto">
          <div className="relative overflow-hidden rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/15 via-card to-primary/5 p-6 md:p-8 shadow-gold-lg">
            <div className="absolute -top-10 -left-10 w-40 h-40 bg-primary/20 rounded-full blur-3xl" />
            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-right flex-1">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-primary mb-2">
                  <Sparkles className="w-4 h-4" />
                  מהות האפליקציה
                </div>
                <h2 className="text-2xl md:text-3xl font-heading font-bold text-foreground mb-2">
                  {g("קבלי תזכורות קדושות בזמן", "קבל תזכורות קדושות בזמן")} 🔔
                </h2>
                <p className="text-sm md:text-base text-muted-foreground">
                  תפילות, צומות, חגים והדלקת נרות — בלחיצה אחת.
                </p>
              </div>
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 bg-gradient-gold text-foreground font-bold px-6 py-3 rounded-lg shadow-gold hover:shadow-gold-lg transition hover:scale-105 whitespace-nowrap"
              >
                <Bell className="w-5 h-5" />
                {g("התחילי עכשיו", "התחל עכשיו")}
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Logged in but no reminders yet
  if (activeTitles.length === 0) {
    return (
      <section className="px-4 pt-6 pb-2">
        <div className="container max-w-4xl mx-auto">
          <div className="relative overflow-hidden rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/15 via-card to-primary/5 p-6 md:p-8 shadow-gold-lg">
            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-right flex-1">
                <h2 className="text-2xl md:text-3xl font-heading font-bold text-foreground mb-2">
                  {g("עדיין לא הפעלת תזכורות", "עדיין לא הפעלת תזכורות")} 💫
                </h2>
                <p className="text-sm md:text-base text-muted-foreground">
                  {g("לחיצה אחת ותקבלי תזכורת לכל תפילה, חג וצום.", "לחיצה אחת ותקבל תזכורת לכל תפילה, חג וצום.")}
                </p>
              </div>
              <button
                onClick={scrollToReminders}
                className="inline-flex items-center gap-2 bg-gradient-gold text-foreground font-bold px-6 py-3 rounded-lg shadow-gold hover:shadow-gold-lg transition hover:scale-105 whitespace-nowrap"
              >
                <Bell className="w-5 h-5" />
                {g("הפעלי בלחיצה", "הפעל בלחיצה")}
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Has reminders — show next one
  return (
    <section className="px-4 pt-6 pb-2">
      <div className="container max-w-4xl mx-auto">
        <button
          onClick={scrollToReminders}
          className="group w-full text-right relative overflow-hidden rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/20 via-card to-primary/5 p-6 md:p-8 shadow-gold-lg hover:shadow-divine transition-all duration-300 hover:-translate-y-0.5"
        >
          <div className="absolute -top-16 -left-16 w-48 h-48 bg-primary/20 rounded-full blur-3xl" />
          <div className="absolute top-3 left-3 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-primary/80">
            {permission === "granted" ? (
              <>
                <Bell className="w-3 h-3" /> פעיל
              </>
            ) : (
              <>
                <Clock className="w-3 h-3" /> {activeTitles.length} תזכורות
              </>
            )}
          </div>

          <div className="relative z-10 flex items-center gap-5">
            {next && (
              <div className="text-5xl md:text-6xl flex-shrink-0 drop-shadow-lg">
                {next.sched.icon}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-primary mb-1 inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                {next?.isTomorrow ? "התזכורת הבאה — מחר" : "התזכורת הבאה היום"}
              </div>
              <h2 className="text-2xl md:text-3xl font-heading font-bold text-foreground mb-1 truncate">
                {next?.title ?? "אין תזכורות מתוזמנות להיום"}
              </h2>
              {next && (
                <div className="flex items-center gap-2 text-sm md:text-base text-muted-foreground">
                  <Clock className="w-4 h-4 text-primary" />
                  <span className="font-bold text-foreground">
                    {pad(next.sched.hour)}:{pad(next.sched.minute)}
                  </span>
                  <span>•</span>
                  <span>
                    {permission === "granted"
                      ? g("תקבלי התראה אוטומטית", "תקבל התראה אוטומטית")
                      : g("הפעלי התראות לקבלת התראה", "הפעל התראות לקבלת התראה")}
                  </span>
                </div>
              )}
            </div>
            <ArrowLeft className="w-6 h-6 text-primary opacity-60 group-hover:opacity-100 group-hover:-translate-x-1 transition-all flex-shrink-0" />
          </div>
        </button>
      </div>
    </section>
  );
};

export default TodayReminderBanner;
