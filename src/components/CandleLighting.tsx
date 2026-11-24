import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Flame, MapPin, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HebcalEvent {
  title: string;
  date: string; // ISO datetime
  category: string; // candles | havdalah | parashat | holiday
  hebrew?: string;
  memo?: string;
}

interface TimesData {
  location: string;
  candles?: HebcalEvent;
  havdalah?: HebcalEvent;
  parasha?: HebcalEvent;
  holiday?: HebcalEvent;
}

const DEFAULT_LOCATIONS = [
  { name: "ירושלים", geonameid: 281184 },
  { name: "תל אביב", geonameid: 293397 },
  { name: "חיפה", geonameid: 294801 },
  { name: "באר שבע", geonameid: 295530 },
  { name: "אילת", geonameid: 295277 },
  { name: "צפת", geonameid: 293100 },
];

const formatTime = (iso: string) => {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
};

const formatDate = (iso: string) => {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long" });
  } catch {
    return "";
  }
};

const CandleLighting = () => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<TimesData | null>(null);
  const [locationId, setLocationId] = useState<number>(() => {
    const saved = localStorage.getItem("candle_geonameid");
    return saved ? Number(saved) : 281184; // Jerusalem default
  });

  const fetchTimes = async (geonameid: number) => {
    setLoading(true);
    try {
      // Get current week candle lighting times
      const today = new Date();
      const start = today.toISOString().slice(0, 10);
      const endDate = new Date(today);
      endDate.setDate(endDate.getDate() + 8);
      const end = endDate.toISOString().slice(0, 10);

      const url = `https://www.hebcal.com/shabbat?cfg=json&geonameid=${geonameid}&M=on&lg=he&start=${start}&end=${end}`;
      const res = await fetch(url);
      const json = await res.json();

      const items: HebcalEvent[] = json.items || [];
      const now = Date.now();

      // Find next candle lighting (after now)
      const candles = items.find(
        (i) => i.category === "candles" && new Date(i.date).getTime() >= now
      );
      // Find next havdalah after that candle lighting
      const havdalah = items.find(
        (i) =>
          i.category === "havdalah" &&
          (!candles || new Date(i.date).getTime() > new Date(candles.date).getTime())
      );
      const parasha = items.find((i) => i.category === "parashat");
      const holiday = items.find((i) => i.category === "holiday");

      setData({
        location: json.location?.title || "",
        candles,
        havdalah,
        parasha,
        holiday,
      });
    } catch (err) {
      console.error("Failed to fetch candle times", err);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimes(locationId);
    localStorage.setItem("candle_geonameid", String(locationId));
  }, [locationId]);

  return (
    <section className="px-4 py-10 max-w-3xl mx-auto">
      <Card className="relative border-0 shadow-gold-lg bg-gradient-parchment overflow-hidden">
        {/* Ornate gold double border */}
        <div className="absolute inset-0 rounded-lg border border-gold/40 pointer-events-none" />
        <div className="absolute inset-[4px] rounded-lg border border-gold/20 pointer-events-none" />

        {/* Glow */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-72 bg-gold/15 rounded-full blur-3xl" />

        <div className="relative p-6 sm:p-8">
          {/* Header */}
          <div className="text-center mb-6">
            <div className="flex items-center justify-center gap-3 mb-2">
              <div className="h-px w-12 bg-gradient-to-l from-gold to-transparent" />
              <Flame className="w-5 h-5 text-gold" />
              <div className="h-px w-12 bg-gradient-to-r from-gold to-transparent" />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-gradient-gold tracking-wide">
              זמני הדלקת נרות
            </h2>
            <p className="text-xs text-muted-foreground/80 tracking-[0.15em] uppercase mt-1">
              שבת קודש
            </p>
          </div>

          {/* Location selector */}
          <div className="flex items-center justify-center gap-2 flex-wrap mb-6">
            <MapPin className="w-4 h-4 text-gold" />
            {DEFAULT_LOCATIONS.map((loc) => (
              <Button
                key={loc.geonameid}
                size="sm"
                variant={locationId === loc.geonameid ? "default" : "outline"}
                onClick={() => setLocationId(loc.geonameid)}
                className={
                  locationId === loc.geonameid
                    ? "bg-gradient-gold text-navy-deep border-0 hover:opacity-90"
                    : "border-gold/30 text-foreground hover:bg-gold/10 hover:border-gold"
                }
              >
                {loc.name}
              </Button>
            ))}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="w-6 h-6 text-gold animate-spin" />
            </div>
          ) : !data ? (
            <p className="text-center text-muted-foreground py-8">
              לא ניתן לטעון את הזמנים כעת
            </p>
          ) : (
            <div className="space-y-4">
              {/* Parasha banner */}
              {data.parasha && (
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">פרשת השבוע</p>
                  <p className="font-display text-xl text-gradient-gold font-semibold">
                    {data.parasha.hebrew || data.parasha.title}
                  </p>
                </div>
              )}

              {/* Holiday banner */}
              {data.holiday && (
                <div className="text-center">
                  <Sparkles className="w-4 h-4 text-gold inline-block ml-1" />
                  <span className="text-sm text-foreground font-semibold">
                    {data.holiday.hebrew || data.holiday.title}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Candle lighting */}
                {data.candles && (
                  <div className="relative p-5 rounded-xl border border-gold/30 bg-card/70 backdrop-blur-xs shadow-gold">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
                        <Flame className="w-5 h-5 text-navy-deep" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider">
                          הדלקת נרות
                        </p>
                        <p className="text-xs text-foreground/80">
                          {formatDate(data.candles.date)}
                        </p>
                      </div>
                    </div>
                    <p className="font-display text-3xl font-bold text-gradient-gold text-center mt-3">
                      {formatTime(data.candles.date)}
                    </p>
                  </div>
                )}

                {/* Havdalah */}
                {data.havdalah && (
                  <div className="relative p-5 rounded-xl border border-gold/30 bg-card/70 backdrop-blur-xs shadow-gold">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-secondary to-navy-deep flex items-center justify-center shadow-gold border border-gold/40">
                        <Sparkles className="w-5 h-5 text-gold" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wider">
                          צאת השבת
                        </p>
                        <p className="text-xs text-foreground/80">
                          {formatDate(data.havdalah.date)}
                        </p>
                      </div>
                    </div>
                    <p className="font-display text-3xl font-bold text-gradient-gold text-center mt-3">
                      {formatTime(data.havdalah.date)}
                    </p>
                  </div>
                )}
              </div>

              {data.location && (
                <p className="text-center text-xs text-muted-foreground/80 mt-4">
                  לפי מיקום: {data.location}
                </p>
              )}
            </div>
          )}
        </div>
      </Card>
    </section>
  );
};

export default CandleLighting;
