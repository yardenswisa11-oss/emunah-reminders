import { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { getRoshChodeshDates } from "@/lib/parashaDates";
import { useBrowserReminders } from "@/hooks/useBrowserReminders";
import { Bell, BellRing } from "lucide-react";
import { toast } from "@/hooks/use-toast";

const MONTHS = [
  { name: "ניסן", icon: "🐑", info: "חודש הגאולה והאביב" },
  { name: "אייר", icon: "🌸", info: "חודש הרפואה - ספירת העומר" },
  { name: "סיוון", icon: "📜", info: "חודש מתן תורה - חג השבועות" },
  { name: "תמוז", icon: "☀️", info: "צום י\"ז בתמוז - תקופת בין המצרים" },
  { name: "אב", icon: "🕯️", info: "תשעה באב - חורבן בית המקדש" },
  { name: "אלול", icon: "📯", info: "חודש התשובה - הכנה לימים נוראים" },
  { name: "תשרי", icon: "🍎", info: "ראש השנה, יום כיפור, סוכות" },
  { name: "חשוון", icon: "🌧️", info: "מרחשוון - תחילת תפילת גשם" },
  { name: "כסלו", icon: "🕎", info: "חודש החנוכה והניסים" },
  { name: "טבת", icon: "❄️", info: "צום עשרה בטבת" },
  { name: "שבט", icon: "🌳", info: "ט\"ו בשבט - ראש השנה לאילנות" },
  { name: "אדר", icon: "🎭", info: "חודש פורים - משנכנס אדר מרבים בשמחה" },
];

const getCurrentHebrewMonth = (): string => {
  try {
    const raw = new Intl.DateTimeFormat("he-u-ca-hebrew", { month: "long" }).format(new Date());
    // Normalize variants
    if (raw.includes("מרחשוון")) return "חשוון";
    if (raw.includes("אדר")) return "אדר";
    return raw;
  } catch {
    return "";
  }
};

const RoshChodesh = () => {
  const rcDates = useMemo(() => {
    const startOfYear = new Date(new Date().getFullYear(), 0, 1);
    return getRoshChodeshDates(startOfYear);
  }, []);
  const { permission, requestPermission } = useBrowserReminders();
  const currentMonth = useMemo(() => getCurrentHebrewMonth(), []);

  const handleEnable = async () => {
    if (permission === "granted") {
      toast({ title: "ההתראות כבר פעילות 🔔", description: "נשלח לך תזכורת לפני כל ראש חודש" });
      return;
    }
    await requestPermission();
  };

  return (
    <section className="py-16 px-4 bg-card/50">
      <div className="container max-w-5xl mx-auto">
        <h2 className="text-4xl font-heading font-bold text-center text-foreground mb-2">
          🌙 ראש חודש
        </h2>
        <p className="text-center text-muted-foreground mb-10">
          החודשים העבריים, משמעותם ותאריכי ראש חודש הקרובים
        </p>

        {currentMonth && (
          <p className="text-center text-sm text-primary font-bold mb-6">
            ✨ אנחנו בחודש <span className="text-gradient-gold">{currentMonth}</span> ✨
          </p>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {MONTHS.map((month, i) => {
            const date = rcDates[month.name];
            const isCurrent = month.name === currentMonth;
            return (
              <Card
                key={month.name}
                className={`bg-card transition-all duration-300 hover:-translate-y-1 cursor-pointer group ${
                  isCurrent
                    ? "border-2 border-primary shadow-gold-lg ring-2 ring-primary/40 bg-gradient-to-br from-primary/10 to-card"
                    : "border-border hover:border-primary/50 hover:shadow-gold"
                }`}
                style={{ animationDelay: `${i * 0.05}s` }}
              >
                <CardContent className="p-5 text-center relative">
                  {isCurrent && (
                    <span className="absolute -top-2 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 bg-gradient-gold text-navy-deep text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow-gold whitespace-nowrap">
                      ✦ החודש הנוכחי ✦
                    </span>
                  )}
                  <span className="text-4xl mb-3 block group-hover:scale-110 transition-transform">
                    {month.icon}
                  </span>
                  <h3 className={`text-xl font-heading font-bold mb-1 ${isCurrent ? "text-primary" : "text-foreground"}`}>
                    {month.name}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                    {month.info}
                  </p>
                  {date && (
                    <div className="space-y-1 pt-2 border-t border-border/50">
                      <div className="text-xs font-semibold text-primary bg-primary/10 rounded-full px-2 py-0.5">
                        {date.gregorian}
                      </div>
                      <div className="text-[11px] font-semibold text-foreground bg-secondary/10 rounded-full px-2 py-0.5">
                        {date.hebrew}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={handleEnable}
            disabled={permission === "unsupported"}
            className="inline-flex items-center gap-2 bg-gradient-gold text-navy-deep font-bold px-8 py-4 rounded-lg text-lg shadow-gold-lg hover:shadow-divine hover:scale-105 transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {permission === "granted" ? <BellRing className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
            {permission === "granted"
              ? "ההתראות פעילות — תקבלי תזכורת לפני כל ראש חודש"
              : permission === "denied"
              ? "ההתראות חסומות — אפשרי אותן בהגדרות הדפדפן"
              : permission === "unsupported"
              ? "הדפדפן לא תומך בהתראות"
              : "🔔 הפעילי התראות לתזכורת לפני כל ראש חודש"}
          </button>
        </div>
      </div>
    </section>
  );
};

export default RoshChodesh;
