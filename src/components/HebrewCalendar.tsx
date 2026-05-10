import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronRight, ChevronLeft, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

interface HebcalItem {
  title: string;
  hebrew?: string;
  date: string; // YYYY-MM-DD or ISO
  category: string; // holiday, parashat, roshchodesh, fast, candles, havdalah
  subcat?: string;
}

interface DayInfo {
  date: Date;
  iso: string;
  hebrewDate?: string;
  events: HebcalItem[];
  reminders: { title: string; description: string | null }[];
}

const HEB_MONTHS_HE = [
  "ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני",
  "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר",
];
const WEEKDAYS_HE = ["א'", "ב'", "ג'", "ד'", "ה'", "ו'", "ש'"];

const isoDate = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const categoryColor = (cat: string) => {
  switch (cat) {
    case "holiday":
    case "roshchodesh":
      return "bg-primary/20 text-primary border-primary/40";
    case "parashat":
      return "bg-secondary/20 text-foreground border-secondary/40";
    case "fast":
      return "bg-destructive/15 text-destructive border-destructive/30";
    case "candles":
    case "havdalah":
      return "bg-accent/30 text-accent-foreground border-accent/50";
    case "reminder":
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/40";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
};

const HebrewCalendar = () => {
  const { user } = useAuth();
  const today = useMemo(() => new Date(), []);
  const [view, setView] = useState<Date>(new Date(today.getFullYear(), today.getMonth(), 1));
  const [events, setEvents] = useState<HebcalItem[]>([]);
  const [hebDates, setHebDates] = useState<Record<string, string>>({});
  const [reminders, setReminders] = useState<{ title: string; description: string | null }[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<string>(isoDate(today));

  // Fetch Hebcal events for the visible month (+ adjacent overflow days)
  useEffect(() => {
    let cancelled = false;
    const year = view.getFullYear();
    const month = view.getMonth() + 1;
    const lastDay = new Date(year, month, 0).getDate();
    setLoading(true);

    const eventsUrl = `https://www.hebcal.com/hebcal?v=1&cfg=json&maj=on&min=on&mod=on&nx=on&year=${year}&month=${month}&ss=on&mf=on&c=on&geo=geoname&geonameid=281184&m=50&s=on&i=on&lg=he`;
    const convertUrl = `https://www.hebcal.com/converter?cfg=json&start=${year}-${String(month).padStart(2, "0")}-01&end=${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}&g2h=1`;

    Promise.all([
      fetch(eventsUrl).then((r) => r.json()).catch(() => ({ items: [] })),
      fetch(convertUrl).then((r) => r.json()).catch(() => ({ hdates: {} })),
    ])
      .then(([evRes, convRes]) => {
        if (cancelled) return;
        const items: HebcalItem[] = (evRes.items || []).map((it: any) => ({
          title: it.title || "",
          hebrew: it.hebrew,
          date: (it.date || "").slice(0, 10),
          category: it.category || "other",
          subcat: it.subcat,
        }));
        setEvents(items);

        const map: Record<string, string> = {};
        if (convRes.hdates) {
          Object.entries(convRes.hdates as Record<string, any>).forEach(([k, v]: [string, any]) => {
            map[k] = v.hebrew || `${v.hd} ${v.hm}`;
          });
        }
        setHebDates(map);
      })
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [view]);

  // Load user reminders
  useEffect(() => {
    if (!user) {
      setReminders([]);
      return;
    }
    supabase
      .from("reminders")
      .select("title, description")
      .eq("user_id", user.id)
      .then(({ data }) => setReminders(data || []));
  }, [user]);

  // Build calendar grid (Sun-Sat, Hebrew RTL feeling but standard week)
  const grid = useMemo(() => {
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const startDay = first.getDay(); // 0=Sun
    const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < startDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(view.getFullYear(), view.getMonth(), d));
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [view]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, HebcalItem[]> = {};
    for (const ev of events) {
      const key = ev.date.slice(0, 10);
      if (!map[key]) map[key] = [];
      map[key].push(ev);
    }
    return map;
  }, [events]);

  // Reminders we can map to dates this month: parshiyot, holidays, fasts that match by title
  const reminderDates = useMemo(() => {
    if (reminders.length === 0) return {} as Record<string, { title: string; description: string | null }[]>;
    const map: Record<string, { title: string; description: string | null }[]> = {};
    for (const ev of events) {
      const key = ev.date.slice(0, 10);
      const evNames = [ev.title, ev.hebrew].filter(Boolean) as string[];
      for (const r of reminders) {
        const matches = evNames.some(
          (n) => n.includes(r.title) || r.title.includes(n) || (ev.category === "parashat" && r.title.includes("פרשת השבוע"))
        );
        if (matches) {
          if (!map[key]) map[key] = [];
          if (!map[key].some((x) => x.title === r.title)) map[key].push(r);
        }
      }
      // weekly Friday → "הדלקת נרות שבת", "פרשת השבוע"
    }
    // attach weekly Friday reminders for shabbat-related
    for (let d = 1; d <= 31; d++) {
      const date = new Date(view.getFullYear(), view.getMonth(), d);
      if (date.getMonth() !== view.getMonth()) break;
      const key = isoDate(date);
      if (date.getDay() === 5) {
        for (const r of reminders) {
          if (["הדלקת נרות שבת", "פרשת השבוע"].includes(r.title)) {
            if (!map[key]) map[key] = [];
            if (!map[key].some((x) => x.title === r.title)) map[key].push(r);
          }
        }
      }
      if (date.getDay() === 6) {
        for (const r of reminders) {
          if (["הבדלה", "סעודה שלישית"].includes(r.title)) {
            if (!map[key]) map[key] = [];
            if (!map[key].some((x) => x.title === r.title)) map[key].push(r);
          }
        }
      }
    }
    return map;
  }, [events, reminders, view]);

  const selectedDay: DayInfo | null = useMemo(() => {
    const d = new Date(selected + "T00:00:00");
    return {
      date: d,
      iso: selected,
      hebrewDate: hebDates[selected],
      events: eventsByDate[selected] || [],
      reminders: reminderDates[selected] || [],
    };
  }, [selected, hebDates, eventsByDate, reminderDates]);

  const goPrev = () => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1));
  const goNext = () => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1));
  const goToday = () => {
    setView(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelected(isoDate(today));
  };

  const monthLabel = `${HEB_MONTHS_HE[view.getMonth()]} ${view.getFullYear()}`;

  // Upcoming events list (next 60 days from today)
  const upcoming = useMemo(() => {
    const todayIso = isoDate(today);
    return events
      .filter((e) => e.date >= todayIso)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 12);
  }, [events, today]);

  return (
    <section className="py-16 px-4">
      <div className="container max-w-6xl mx-auto">
        <h2 className="text-4xl font-heading font-bold text-center text-foreground mb-2">
          📅 יומן עברי-לועזי
        </h2>
        <p className="text-center text-muted-foreground mb-8">
          פרשות השבוע, חגים, ראשי חודשים והתזכורות שלך - הכל במקום אחד
        </p>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Calendar */}
          <Card className="lg:col-span-2 border-primary/20">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <Button variant="ghost" size="icon" onClick={goPrev} aria-label="חודש קודם">
                  <ChevronRight className="w-5 h-5" />
                </Button>
                <div className="text-center">
                  <h3 className="text-xl font-heading font-bold text-foreground">{monthLabel}</h3>
                  <button onClick={goToday} className="text-xs text-primary hover:underline">
                    חזרה להיום
                  </button>
                </div>
                <Button variant="ghost" size="icon" onClick={goNext} aria-label="חודש הבא">
                  <ChevronLeft className="w-5 h-5" />
                </Button>
              </div>

              {loading && (
                <div className="flex justify-center py-2 text-muted-foreground text-sm">
                  <Loader2 className="w-4 h-4 animate-spin ml-2" /> טוען נתוני יומן...
                </div>
              )}

              <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-muted-foreground mb-1">
                {WEEKDAYS_HE.map((d) => (
                  <div key={d} className="py-1">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {grid.map((cell, idx) => {
                  if (!cell) return <div key={idx} className="aspect-square" />;
                  const key = isoDate(cell);
                  const isToday = key === isoDate(today);
                  const isSelected = key === selected;
                  const dayEvents = eventsByDate[key] || [];
                  const dayReminders = reminderDates[key] || [];
                  const heb = hebDates[key];
                  const hasParasha = dayEvents.some((e) => e.category === "parashat");
                  const hasHoliday = dayEvents.some((e) => e.category === "holiday" || e.category === "roshchodesh");
                  const hasFast = dayEvents.some((e) => e.category === "fast");
                  const hasReminder = dayReminders.length > 0;

                  return (
                    <button
                      key={key}
                      onClick={() => setSelected(key)}
                      className={cn(
                        "aspect-square rounded-md border text-xs p-1 flex flex-col items-center justify-start transition-all hover:border-primary",
                        isSelected ? "border-primary bg-primary/10 shadow-gold" : "border-border bg-card",
                        isToday && !isSelected && "ring-2 ring-primary/40"
                      )}
                    >
                      <span className={cn("font-bold", isToday && "text-primary")}>{cell.getDate()}</span>
                      {heb && (
                        <span className="text-[9px] text-muted-foreground leading-none truncate w-full">
                          {heb.split(" ")[0]}
                        </span>
                      )}
                      <div className="flex gap-0.5 mt-auto">
                        {hasHoliday && <span className="w-1.5 h-1.5 rounded-full bg-primary" />}
                        {hasParasha && <span className="w-1.5 h-1.5 rounded-full bg-secondary" />}
                        {hasFast && <span className="w-1.5 h-1.5 rounded-full bg-destructive" />}
                        {hasReminder && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center justify-center gap-3 mt-4 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-primary" /> חג / ר"ח</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-secondary" /> פרשה</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-destructive" /> צום</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> תזכורת שלך</span>
              </div>
            </CardContent>
          </Card>

          {/* Selected day details */}
          <Card className="border-primary/20">
            <CardContent className="p-4 sm:p-6">
              <h3 className="font-heading font-bold text-foreground text-lg mb-1">
                {selectedDay && (
                  <>
                    {selectedDay.date.getDate()} ב{HEB_MONTHS_HE[selectedDay.date.getMonth()]} {selectedDay.date.getFullYear()}
                  </>
                )}
              </h3>
              {selectedDay?.hebrewDate && (
                <p className="text-sm text-primary font-semibold mb-4">{selectedDay.hebrewDate}</p>
              )}

              {selectedDay && selectedDay.events.length === 0 && selectedDay.reminders.length === 0 && (
                <p className="text-sm text-muted-foreground">אין אירועים או תזכורות ליום זה.</p>
              )}

              <div className="space-y-2">
                {selectedDay?.events.map((ev, i) => (
                  <Badge
                    key={`ev-${i}`}
                    variant="outline"
                    className={cn("block w-full text-right py-2 px-3 whitespace-normal", categoryColor(ev.category))}
                  >
                    {ev.hebrew || ev.title}
                  </Badge>
                ))}
                {selectedDay?.reminders.map((r, i) => (
                  <Badge
                    key={`r-${i}`}
                    variant="outline"
                    className={cn("block w-full text-right py-2 px-3 whitespace-normal", categoryColor("reminder"))}
                  >
                    🔔 {r.title}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Upcoming list */}
        <Card className="mt-6 border-primary/20">
          <CardContent className="p-4 sm:p-6">
            <h3 className="font-heading font-bold text-foreground text-lg mb-3">
              ✨ אירועים קרובים
            </h3>
            {upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground">אין אירועים קרובים בחודש זה.</p>
            ) : (
              <ul className="divide-y divide-border">
                {upcoming.map((ev, i) => {
                  const d = new Date(ev.date + "T00:00:00");
                  return (
                    <li key={i} className="py-2 flex items-center justify-between gap-3">
                      <button
                        onClick={() => {
                          setView(new Date(d.getFullYear(), d.getMonth(), 1));
                          setSelected(ev.date.slice(0, 10));
                        }}
                        className="text-sm font-semibold text-foreground hover:text-primary text-right flex-1"
                      >
                        {ev.hebrew || ev.title}
                      </button>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {d.getDate()}/{d.getMonth() + 1} · {hebDates[ev.date.slice(0, 10)] || ""}
                      </span>
                      <Badge variant="outline" className={cn("text-[10px]", categoryColor(ev.category))}>
                        {ev.category === "holiday" ? "חג" :
                          ev.category === "parashat" ? "פרשה" :
                          ev.category === "fast" ? "צום" :
                          ev.category === "roshchodesh" ? "ר\"ח" :
                          ev.category === "candles" ? "נרות" :
                          ev.category === "havdalah" ? "הבדלה" : ev.category}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

export default HebrewCalendar;
