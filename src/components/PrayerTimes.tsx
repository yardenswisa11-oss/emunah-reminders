import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sun, Sunrise, Sunset, Clock, Moon, MapPin, Sparkles, BookOpen } from "lucide-react";

const CITIES: { id: string; name: string; geonameid: number }[] = [
  { id: "jerusalem", name: "ירושלים", geonameid: 281184 },
  { id: "telaviv", name: "תל אביב", geonameid: 293397 },
  { id: "haifa", name: "חיפה", geonameid: 294801 },
  { id: "beersheva", name: "באר שבע", geonameid: 295530 },
  { id: "bneibrak", name: "בני ברק", geonameid: 295721 },
  { id: "netanya", name: "נתניה", geonameid: 294071 },
  { id: "ashdod", name: "אשדוד", geonameid: 295629 },
  { id: "petahtikva", name: "פתח תקווה", geonameid: 293918 },
  { id: "rishon", name: "ראשון לציון", geonameid: 293703 },
  { id: "tiberias", name: "טבריה", geonameid: 293322 },
  { id: "tzfat", name: "צפת", geonameid: 293100 },
  { id: "eilat", name: "אילת", geonameid: 295277 },
  { id: "modiin", name: "מודיעין", geonameid: 6693679 },
  { id: "rehovot", name: "רחובות", geonameid: 293725 },
  { id: "ashkelon", name: "אשקלון", geonameid: 295620 },
  { id: "holon", name: "חולון", geonameid: 294778 },
  { id: "ramatgan", name: "רמת גן", geonameid: 293788 },
];

const STORAGE_KEY = "prayerTimes.cityId";

interface ZmanimRow {
  label: string;
  key: string;
  icon: typeof Sun;
  prayerTag?: string;
}

const ROWS: ZmanimRow[] = [
  { label: "עלות השחר", key: "alotHaShachar", icon: Sunrise, prayerTag: "תחילת שחרית" },
  { label: "זריחה", key: "sunrise", icon: Sun },
  { label: "סוף זמן ק״ש", key: "sofZmanShma", icon: Clock },
  { label: "סוף זמן תפילה", key: "sofZmanTfilla", icon: Clock, prayerTag: "סוף שחרית" },
  { label: "חצות היום", key: "chatzot", icon: Sun, prayerTag: "סוף קבוע שחרית" },
  { label: "מנחה גדולה", key: "minchaGedola", icon: Clock, prayerTag: "תחילת מנחה" },
  { label: "פלג המנחה", key: "plagHaMincha", icon: Sunset, prayerTag: "מנחה קטנה" },
  { label: "שקיעה", key: "sunset", icon: Sunset, prayerTag: "סוף מנחה" },
  { label: "צאת הכוכבים", key: "tzeit7083deg", icon: Moon, prayerTag: "תחילת ערבית" },
];

const formatTime = (iso?: string) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit", hour12: false });
};

const formatDate = (d: Date) =>
  d.toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long" });

const PrayerTimes = () => {
  const [cityId, setCityId] = useState<string>(() => {
    if (typeof window === "undefined") return "jerusalem";
    return localStorage.getItem(STORAGE_KEY) || "jerusalem";
  });
  const [times, setTimes] = useState<Record<string, string> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const city = useMemo(() => CITIES.find((c) => c.id === cityId) ?? CITIES[0], [cityId]);
  const today = useMemo(() => new Date(), []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, cityId);
  }, [cityId]);

  useEffect(() => {
    let cancelled = false;
    const fetchTimes = async () => {
      setLoading(true);
      setError(null);
      try {
        const dateStr = today.toISOString().slice(0, 10);
        const url = `https://www.hebcal.com/zmanim?cfg=json&geonameid=${city.geonameid}&date=${dateStr}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error("שגיאה בטעינת הזמנים");
        const data = await res.json();
        if (!cancelled) setTimes(data?.times ?? {});
      } catch (e: any) {
        if (!cancelled) setError(e?.message || "שגיאה");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchTimes();
    return () => {
      cancelled = true;
    };
  }, [city.geonameid, today]);

  return (
    <section id="prayer-times" className="px-4 py-8 max-w-4xl mx-auto scroll-mt-24">
      {/* Banner */}
      <div className="relative mb-6 rounded-2xl overflow-hidden border-2 border-gold/60 bg-gradient-to-br from-navy-deep via-sapphire to-royal-purple shadow-gold-lg">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,hsl(var(--gold)/0.25),transparent_50%),radial-gradient(circle_at_80%_80%,hsl(var(--gold)/0.2),transparent_50%)]" />
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-gold to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-gold to-transparent" />
        <div className="relative px-5 py-6 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-gradient-gold text-navy-deep font-bold text-[11px] tracking-[0.2em] shadow-gold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            זמני היום
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-gradient-gold leading-tight mb-1">
            ✦ זמני תפילה לפי מיקום ✦
          </h2>
          <p className="text-sm sm:text-base text-warm-white/85 max-w-md mx-auto">
            {formatDate(today)} · {city.name}
          </p>
        </div>
      </div>

      <Card className="relative overflow-hidden border-0 bg-gradient-night shadow-gold-lg">
        <div className="absolute inset-0 rounded-lg border border-gold/40 pointer-events-none" />
        <div className="relative p-5 sm:p-6">
          {/* City selector */}
          <div className="mb-5 flex items-center gap-3">
            <div className="relative">
              <div className="absolute inset-0 bg-gold/40 rounded-full blur-md animate-pulse-glow" />
              <div className="relative w-10 h-10 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
                <MapPin className="w-5 h-5 text-navy-deep" />
              </div>
            </div>
            <div className="flex-1">
              <label className="block text-[11px] font-bold text-gold tracking-wider uppercase mb-1">
                ✦ בחר/י עיר ✦
              </label>
              <Select value={cityId} onValueChange={setCityId}>
                <SelectTrigger className="w-full bg-black/40 border-gold/40 text-white">
                  <SelectValue placeholder="בחר עיר" />
                </SelectTrigger>
                <SelectContent className="bg-navy-deep border-gold/40 max-h-72">
                  {CITIES.map((c) => (
                    <SelectItem key={c.id} value={c.id} className="text-white focus:bg-gold/20 focus:text-gold">
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Times */}
          {loading && (
            <div className="py-10 text-center text-warm-white/70 text-sm">טוען זמנים…</div>
          )}
          {error && (
            <div className="py-6 text-center text-red-300 text-sm">{error}</div>
          )}
          {!loading && !error && times && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ROWS.map((row) => {
                const Icon = row.icon;
                return (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-black/40 border border-gold/30 hover:border-gold/60 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-gold/15 border border-gold/40 flex items-center justify-center">
                        <Icon className="w-3.5 h-3.5 text-gold" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm text-warm-white/90">{row.label}</span>
                        {row.prayerTag && (
                          <span className="text-[10px] text-gold/80 font-semibold">
                            {row.prayerTag}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-sm font-bold text-gold tabular-nums">
                      {formatTime(times[row.key])}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* מדריך זמני תפילה */}
          {!loading && !error && times && (
            <div className="mt-5 rounded-xl border border-gold/40 bg-black/30 p-4">
              <div className="flex items-center gap-2 mb-3">
                <BookOpen className="w-4 h-4 text-gold" />
                <h3 className="text-sm font-bold text-gold">מדריך זמני תפילה</h3>
              </div>
              <div className="space-y-2 text-xs text-warm-white/85 leading-relaxed">
                <div className="flex items-start gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-gold mt-1.5 shrink-0" />
                  <span>
                    <strong className="text-gold">שחרית</strong> — אפשר להתפלל מ{" "}
                    <span className="text-gold font-semibold">{formatTime(times.alotHaShachar)}</span>{" "}
                    (עלות השחר) ועד{" "}
                    <span className="text-gold font-semibold">{formatTime(times.chatzot)}</span>{" "}
                    (חצות היום). הזמן האופטימלי עד{" "}
                    <span className="text-gold font-semibold">{formatTime(times.sofZmanTfilla)}</span>{" "}
                    (סוף זמן תפילה).
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-gold mt-1.5 shrink-0" />
                  <span>
                    <strong className="text-gold">מנחה</strong> — אפשר להתפלל מ{" "}
                    <span className="text-gold font-semibold">{formatTime(times.minchaGedola)}</span>{" "}
                    (מנחה גדולה) ועד{" "}
                    <span className="text-gold font-semibold">{formatTime(times.sunset)}</span>{" "}
                    (שקיעה). מי שצריך יכול להקדים מ{" "}
                    <span className="text-gold font-semibold">{formatTime(times.plagHaMincha)}</span>{" "}
                    (פלג המנחה).
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-gold mt-1.5 shrink-0" />
                  <span>
                    <strong className="text-gold">ערבית</strong> — מתפללים מ{" "}
                    <span className="text-gold font-semibold">{formatTime(times.tzeit7083deg)}</span>{" "}
                    (צאת הכוכבים) ואילך. לכתחילה עד חצות הלילה, ובשעת הדחק אפשר גם עד עלות השחר.
                  </span>
                </div>
              </div>
            </div>
          )}

          <p className="mt-4 text-[11px] text-warm-white/60 text-center">
            הזמנים מסופקים על ידי Hebcal · להלכה למעשה התייעצו עם רב מקומי
          </p>
        </div>
      </Card>
    </section>
  );
};

export default PrayerTimes;
