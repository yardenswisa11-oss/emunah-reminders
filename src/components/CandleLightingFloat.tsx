import { useCallback, useEffect, useState } from "react";
import { Flame, MapPin, Sparkles, X, ChevronLeft, ChevronDown } from "lucide-react";

const LOCATIONS = [
  { name: "ירושלים", geonameid: 281184 },
  { name: "תל אביב", geonameid: 293397 },
  { name: "חיפה", geonameid: 294801 },
  { name: "באר שבע", geonameid: 295530 },
  { name: "אילת", geonameid: 295277 },
  { name: "צפת", geonameid: 293100 },
];

interface HebcalEvent {
  title: string;
  date: string;
  category: string;
  hebrew?: string;
}

const formatTime = (iso: string) => {
  try {
    return new Date(iso).toLocaleTimeString("he-IL", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
};

const formatShortDate = (iso: string) => {
  try {
    return new Date(iso).toLocaleDateString("he-IL", {
      weekday: "short",
      day: "numeric",
      month: "numeric",
    });
  } catch {
    return "";
  }
};

const CandleLightingFloat = () => {
  const [candles, setCandles] = useState<HebcalEvent | null>(null);
  const [havdalah, setHavdalah] = useState<HebcalEvent | null>(null);
  const [parasha, setParasha] = useState<HebcalEvent | null>(null);
  const [open, setOpen] = useState(true);
  const [hidden] = useState(false);
  const [locationId, setLocationId] = useState<number>(() => {
    const saved = localStorage.getItem("candle_geonameid");
    return saved ? Number(saved) : 281184;
  });
  const [showLocations, setShowLocations] = useState(false);
  const [atTop, setAtTop] = useState(true);

  useEffect(() => {
    const onScroll = () => setAtTop(window.scrollY < 200);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("candle_float_open");
    if (saved === "0") setOpen(false);
    else if (saved === null && typeof window !== "undefined" && window.innerWidth < 768) {
      setOpen(false);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("candle_float_open", open ? "1" : "0");
  }, [open]);

  useEffect(() => {
    localStorage.setItem("candle_geonameid", String(locationId));
    const today = new Date();
    const start = today.toISOString().slice(0, 10);
    const endDate = new Date(today);
    endDate.setDate(endDate.getDate() + 8);
    const end = endDate.toISOString().slice(0, 10);

    fetch(
      `https://www.hebcal.com/shabbat?cfg=json&geonameid=${locationId}&M=on&lg=he&start=${start}&end=${end}`
    )
      .then((r) => r.json())
      .then((json) => {
        const items: HebcalEvent[] = json.items || [];
        const now = Date.now();
        const c =
          items.find(
            (i) => i.category === "candles" && new Date(i.date).getTime() >= now
          ) || null;
        const h =
          items.find(
            (i) =>
              i.category === "havdalah" &&
              (!c || new Date(i.date).getTime() > new Date(c.date).getTime())
          ) || null;
        setCandles(c);
        setHavdalah(h);
        setParasha(items.find((i) => i.category === "parashat") || null);
      })
      .catch(() => {});
  }, [locationId]);

  if (hidden || !atTop || (!candles && !havdalah)) return null;

  return (
    <div className="fixed left-2 top-20 md:left-3 md:top-24 z-50 select-none">
      <div className="md:hidden relative">
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="זמני הדלקת נרות"
          aria-expanded={open}
          className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-gradient-gold text-navy-deep px-3 py-1.5 shadow-gold-lg leading-none"
        >
          <Flame className="w-3.5 h-3.5 shrink-0" />
          <span className="text-[11px] font-bold">
            {candles ? formatTime(candles.date) : "שבת"}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>

        {open && (
          <div
            dir="rtl"
            className="fixed left-2 right-2 top-32 w-auto max-w-xs mx-auto rounded-xl border border-gold/40 bg-gradient-to-br from-navy-deep/95 to-card/95 backdrop-blur-md shadow-gold-lg p-3 animate-fade-in z-50"
          >
            <button
              onClick={() => setOpen(false)}
              aria-label="סגור"
              className="absolute -left-2 -top-2 w-6 h-6 rounded-full bg-gradient-gold text-navy-deep flex items-center justify-center shadow-gold"
            >
              <X className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center justify-center gap-1.5 mb-2">
              <div className="h-px flex-1 bg-gradient-to-l from-gold/60 to-transparent" />
              <span className="text-[10px] font-bold text-gradient-gold tracking-widest uppercase">
                שבת קודש
              </span>
              <div className="h-px flex-1 bg-gradient-to-r from-gold/60 to-transparent" />
            </div>

            <div className="mb-2">
              <div className="flex items-center justify-center gap-1 mb-1">
                <MapPin className="w-3 h-3 text-gold" />
                <span className="text-[10px] font-semibold text-foreground">
                  בחרי אזור
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {LOCATIONS.map((loc) => (
                  <button
                    key={loc.geonameid}
                    onClick={() => setLocationId(loc.geonameid)}
                    className={`text-[10px] py-1 rounded-md transition-colors ${
                      locationId === loc.geonameid
                        ? "bg-gradient-gold text-navy-deep font-bold"
                        : "border border-gold/20 text-foreground/80 hover:bg-gold/10"
                    }`}
                  >
                    {loc.name}
                  </button>
                ))}
              </div>
            </div>

            {parasha && (
              <div className="text-center mb-2 px-1">
                <p className="text-[9px] text-muted-foreground uppercase tracking-wider">
                  פרשת השבוע
                </p>
                <p className="font-display text-sm font-bold text-gradient-gold leading-tight">
                  {parasha.hebrew || parasha.title}
                </p>
              </div>
            )}

            <div className="space-y-2">
              {candles && (
                <div className="rounded-lg border border-gold/30 bg-card/50 p-2 text-center">
                  <div className="flex items-center justify-center gap-1 mb-0.5">
                    <Flame className="w-3 h-3 text-gold" />
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                      הדלקת נרות
                    </p>
                  </div>
                  <p className="text-[10px] text-foreground/70">
                    {formatShortDate(candles.date)}
                  </p>
                  <p className="font-display text-xl font-bold text-gradient-gold leading-tight">
                    {formatTime(candles.date)}
                  </p>
                </div>
              )}

              {havdalah && (
                <div className="rounded-lg border border-gold/30 bg-card/50 p-2 text-center">
                  <div className="flex items-center justify-center gap-1 mb-0.5">
                    <Sparkles className="w-3 h-3 text-gold" />
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                      צאת השבת
                    </p>
                  </div>
                  <p className="text-[10px] text-foreground/70">
                    {formatShortDate(havdalah.date)}
                  </p>
                  <p className="font-display text-xl font-bold text-gradient-gold leading-tight">
                    {formatTime(havdalah.date)}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>


      <div className="hidden md:block">
        {open ? (
        <div className="relative w-44 rounded-xl border border-gold/40 bg-gradient-to-br from-navy-deep/95 to-card/95 backdrop-blur-md shadow-gold-lg p-3 animate-fade-in">
          {/* Close (collapse) */}
          <button
            onClick={() => setOpen(false)}
            aria-label="צמצם"
            className="absolute -left-2 -top-2 w-6 h-6 rounded-full bg-gradient-gold text-navy-deep flex items-center justify-center shadow-gold hover:scale-110 transition-transform"
          >
            <X className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center justify-center gap-1.5 mb-2">
            <div className="h-px flex-1 bg-gradient-to-l from-gold/60 to-transparent" />
            <span className="text-[10px] font-bold text-gradient-gold tracking-widest uppercase">
              שבת קודש
            </span>
            <div className="h-px flex-1 bg-gradient-to-r from-gold/60 to-transparent" />
          </div>

          {/* Location selector */}
          <div className="mb-2">
            <button
              onClick={() => setShowLocations((v) => !v)}
              className="w-full flex items-center justify-center gap-1 px-2 py-1 rounded-md border border-gold/30 bg-card/40 hover:bg-gold/10 transition-colors"
            >
              <MapPin className="w-3 h-3 text-gold" />
              <span className="text-[10px] font-semibold text-foreground">
                {LOCATIONS.find((l) => l.geonameid === locationId)?.name || "אזור"}
              </span>
            </button>
            {showLocations && (
              <div className="grid grid-cols-2 gap-1 mt-1.5 animate-fade-in">
                {LOCATIONS.map((loc) => (
                  <button
                    key={loc.geonameid}
                    onClick={() => {
                      setLocationId(loc.geonameid);
                      setShowLocations(false);
                    }}
                    className={`text-[10px] py-1 rounded-md transition-colors ${
                      locationId === loc.geonameid
                        ? "bg-gradient-gold text-navy-deep font-bold"
                        : "border border-gold/20 text-foreground/80 hover:bg-gold/10"
                    }`}
                  >
                    {loc.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {parasha && (
            <div className="text-center mb-2 px-1">
              <p className="text-[9px] text-muted-foreground uppercase tracking-wider">
                פרשת השבוע
              </p>
              <p className="font-display text-sm font-bold text-gradient-gold leading-tight">
                {parasha.hebrew || parasha.title}
              </p>
            </div>
          )}

          <div className="space-y-2">
            {candles && (
              <div className="rounded-lg border border-gold/30 bg-card/50 p-2 text-center">
                <div className="flex items-center justify-center gap-1 mb-0.5">
                  <Flame className="w-3 h-3 text-gold" />
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                    הדלקת נרות
                  </p>
                </div>
                <p className="text-[10px] text-foreground/70">
                  {formatShortDate(candles.date)}
                </p>
                <p className="font-display text-xl font-bold text-gradient-gold leading-tight">
                  {formatTime(candles.date)}
                </p>
              </div>
            )}

            {havdalah && (
              <div className="rounded-lg border border-gold/30 bg-card/50 p-2 text-center">
                <div className="flex items-center justify-center gap-1 mb-0.5">
                  <Sparkles className="w-3 h-3 text-gold" />
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                    צאת השבת
                  </p>
                </div>
                <p className="text-[10px] text-foreground/70">
                  {formatShortDate(havdalah.date)}
                </p>
                <p className="font-display text-xl font-bold text-gradient-gold leading-tight">
                  {formatTime(havdalah.date)}
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          aria-label="זמני הדלקת נרות"
          className="flex items-center gap-1.5 px-2 py-2 rounded-r-full bg-gradient-gold text-navy-deep shadow-gold-lg hover:scale-105 transition-transform"
        >
          <Flame className="w-4 h-4" />
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
      )}
      </div>
    </div>
  );
};

export default CandleLightingFloat;
