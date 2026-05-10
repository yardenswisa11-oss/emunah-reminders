import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HDate } from "@hebcal/core";

type Nusach = "sfaradi" | "ashkenazi";

const SEFIROT = ["חסד", "גבורה", "תפארת", "נצח", "הוד", "יסוד", "מלכות"];

interface OmerDay {
  day: number;
  week: number;
  dayInWeek: number;
  sefira: string;
}

const OMER_DATA: OmerDay[] = Array.from({ length: 49 }, (_, i) => {
  const day = i + 1;
  const week = Math.floor(i / 7) + 1;
  const dayInWeek = (i % 7) + 1;
  const sefira = `${SEFIROT[dayInWeek - 1]} שב${SEFIROT[week - 1]}`;
  return { day, week, dayInWeek, sefira };
});

const hebrewNumbers: Record<number, string> = {
  1: "אחד", 2: "שני", 3: "שלושה", 4: "ארבעה", 5: "חמישה",
  6: "שישה", 7: "שבעה", 8: "שמונה", 9: "תשעה", 10: "עשרה",
  11: "אחד עשר", 12: "שנים עשר", 13: "שלושה עשר", 14: "ארבעה עשר",
  15: "חמישה עשר", 16: "שישה עשר", 17: "שבעה עשר", 18: "שמונה עשר",
  19: "תשעה עשר", 20: "עשרים", 21: "אחד ועשרים", 22: "שנים ועשרים",
  23: "שלושה ועשרים", 24: "ארבעה ועשרים", 25: "חמישה ועשרים",
  26: "שישה ועשרים", 27: "שבעה ועשרים", 28: "שמונה ועשרים",
  29: "תשעה ועשרים", 30: "שלושים", 31: "אחד ושלושים", 32: "שנים ושלושים",
  33: "שלושה ושלושים", 34: "ארבעה ושלושים", 35: "חמישה ושלושים",
  36: "שישה ושלושים", 37: "שבעה ושלושים", 38: "שמונה ושלושים",
  39: "תשעה ושלושים", 40: "ארבעים", 41: "אחד וארבעים", 42: "שנים וארבעים",
  43: "שלושה וארבעים", 44: "ארבעה וארבעים", 45: "חמישה וארבעים",
  46: "שישה וארבעים", 47: "שבעה וארבעים", 48: "שמונה וארבעים", 49: "תשעה וארבעים",
};

const weekWords = (n: number): string => {
  if (n === 1) return "שבוע אחד";
  if (n === 2) return "שני שבועות";
  return `${hebrewNumbers[n]} שבועות`;
};

const dayWords = (n: number): string => {
  if (n === 1) return "יום אחד";
  if (n === 2) return "שני ימים";
  return `${hebrewNumbers[n]} ימים`;
};

const getBracha = (day: number, nusach: Nusach): string => {
  const weeks = Math.floor(day / 7);
  const remaining = day % 7;

  const prefix = nusach === "sfaradi"
    ? "בָּרוּךְ אַתָּה ה' אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם, אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ עַל סְפִירַת הָעֹמֶר."
    : "בָּרוּךְ אַתָּה ה' אֱלֹקֵינוּ מֶלֶךְ הָעוֹלָם, אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ עַל סְפִירַת הָעֹמֶר.";

  let countText: string;
  if (day === 1) {
    countText = "הַיּוֹם יוֹם אֶחָד לָעֹמֶר.";
  } else if (day < 7) {
    countText = `הַיּוֹם ${hebrewNumbers[day]} ימים לָעֹמֶר.`;
  } else if (day === 7) {
    countText = "הַיּוֹם שבעה ימים, שהם שבוע אחד לָעֹמֶר.";
  } else {
    countText = `הַיּוֹם ${hebrewNumbers[day]} ימים, שהם ${weekWords(weeks)}`;
    if (remaining > 0) {
      countText += ` ו${dayWords(remaining)}`;
    }
    countText += " לָעֹמֶר.";
  }

  return `${prefix}\n\n${countText}`;
};

// Compute today's omer day (1-49) or 0 if not in omer period
const getTodayOmerDay = (): number => {
  const today = new HDate(new Date());
  // Omer day 1 = night of 16 Nisan. Day 49 = 5 Sivan.
  const year = today.getFullYear();
  const omerStart = new HDate(16, "Nisan", year);
  const dayNum = today.abs() - omerStart.abs() + 1;
  return dayNum >= 1 && dayNum <= 49 ? dayNum : 0;
};

const SefiratHaOmer = () => {
  const [nusach, setNusach] = useState<Nusach>("sfaradi");
  const todayOmer = useMemo(() => getTodayOmerDay(), []);
  const [selectedDay, setSelectedDay] = useState(todayOmer || 1);

  useEffect(() => {
    if (todayOmer) setSelectedDay(todayOmer);
  }, [todayOmer]);

  const currentOmer = OMER_DATA.find(d => d.day === selectedDay);

  return (
    <section className="py-16 px-4">
      <div className="container max-w-4xl mx-auto">
        <h2 className="text-4xl font-heading font-bold text-center text-foreground mb-2">
          ✨ ספירת העומר
        </h2>
        <p className="text-center text-muted-foreground mb-2">בחר נוסח וספור את העומר</p>
        {todayOmer > 0 ? (
          <p className="text-center text-primary font-bold mb-8">
            🌟 היום: יום {todayOmer} לעומר
          </p>
        ) : (
          <p className="text-center text-muted-foreground text-sm mb-8">
            ספירת העומר מתחילה במוצאי חג הפסח (ט״ז בניסן)
          </p>
        )}

        <div className="flex justify-center gap-4 mb-8">
          <button
            onClick={() => setNusach("sfaradi")}
            className={`px-6 py-3 rounded-lg font-bold transition-all duration-300 ${
              nusach === "sfaradi"
                ? "bg-gradient-gold text-foreground shadow-gold"
                : "bg-muted text-muted-foreground hover:bg-cream-dark"
            }`}
          >
            נוסח ספרדי
          </button>
          <button
            onClick={() => setNusach("ashkenazi")}
            className={`px-6 py-3 rounded-lg font-bold transition-all duration-300 ${
              nusach === "ashkenazi"
                ? "bg-gradient-gold text-foreground shadow-gold"
                : "bg-muted text-muted-foreground hover:bg-cream-dark"
            }`}
          >
            נוסח אשכנזי
          </button>
        </div>

        <div className="grid grid-cols-7 gap-2 mb-8">
          {OMER_DATA.map((day) => {
            const isToday = day.day === todayOmer;
            const isSelected = selectedDay === day.day;
            return (
              <button
                key={day.day}
                onClick={() => setSelectedDay(day.day)}
                className={`aspect-square rounded-lg flex items-center justify-center text-sm font-bold transition-all duration-200 relative ${
                  isSelected
                    ? "bg-gradient-gold text-foreground shadow-gold scale-110"
                    : isToday
                    ? "bg-primary/20 text-primary border-2 border-primary"
                    : "bg-card text-foreground hover:bg-cream-dark border border-border"
                }`}
                title={day.sefira}
              >
                {day.day}
              </button>
            );
          })}
        </div>

        {currentOmer && (
          <Card className="bg-card border-primary/30 shadow-gold-lg">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-heading text-foreground">
                יום {selectedDay} - {currentOmer.sefira}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg leading-relaxed text-center whitespace-pre-line font-heading text-foreground">
                {getBracha(selectedDay, nusach)}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </section>
  );
};

export default SefiratHaOmer;
