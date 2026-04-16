import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Nusach = "sfaradi" | "ashkenazi";

const OMER_DATA = [
  { day: 1, week: 1, dayInWeek: 1, sefira: "חסד שבחסד" },
  { day: 2, week: 1, dayInWeek: 2, sefira: "גבורה שבחסד" },
  { day: 3, week: 1, dayInWeek: 3, sefira: "תפארת שבחסד" },
  { day: 4, week: 1, dayInWeek: 4, sefira: "נצח שבחסד" },
  { day: 5, week: 1, dayInWeek: 5, sefira: "הוד שבחסד" },
  { day: 6, week: 1, dayInWeek: 6, sefira: "יסוד שבחסד" },
  { day: 7, week: 1, dayInWeek: 7, sefira: "מלכות שבחסד" },
  { day: 8, week: 2, dayInWeek: 1, sefira: "חסד שבגבורה" },
  { day: 9, week: 2, dayInWeek: 2, sefira: "גבורה שבגבורה" },
  { day: 10, week: 2, dayInWeek: 3, sefira: "תפארת שבגבורה" },
  { day: 11, week: 2, dayInWeek: 4, sefira: "נצח שבגבורה" },
  { day: 12, week: 2, dayInWeek: 5, sefira: "הוד שבגבורה" },
  { day: 13, week: 2, dayInWeek: 6, sefira: "יסוד שבגבורה" },
  { day: 14, week: 2, dayInWeek: 7, sefira: "מלכות שבגבורה" },
];

const hebrewNumbers: Record<number, string> = {
  1: "אחד", 2: "שנים", 3: "שלושה", 4: "ארבעה", 5: "חמישה",
  6: "שישה", 7: "שבעה", 8: "שמונה", 9: "תשעה", 10: "עשרה",
  11: "אחד עשר", 12: "שנים עשר", 13: "שלושה עשר", 14: "ארבעה עשר",
};

const getBracha = (day: number, nusach: Nusach): string => {
  const dayText = hebrewNumbers[day] || day.toString();
  const weeks = Math.floor((day - 1) / 7);
  const remaining = ((day - 1) % 7) + 1;

  const prefix = nusach === "sfaradi"
    ? "בָּרוּךְ אַתָּה ה' אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם, אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ עַל סְפִירַת הָעֹמֶר."
    : "בָּרוּךְ אַתָּה ה' אֱלֹקֵינוּ מֶלֶךְ הָעוֹלָם, אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ עַל סְפִירַת הָעֹמֶר.";

  let countText = `הַיּוֹם ${dayText} יוֹם`;
  if (weeks > 0) {
    countText += `, שֶׁהֵם ${weeks > 1 ? weeks : ""} שָׁבוּעַ${weeks > 1 ? "וֹת" : ""}`;
    if (remaining > 1) {
      countText += ` ו${hebrewNumbers[remaining]} יָמִים`;
    }
  }
  countText += " לָעֹמֶר.";

  return `${prefix}\n\n${countText}`;
};

const SefiratHaOmer = () => {
  const [nusach, setNusach] = useState<Nusach>("sfaradi");
  const [selectedDay, setSelectedDay] = useState(1);

  const currentOmer = OMER_DATA.find(d => d.day === selectedDay);

  return (
    <section className="py-16 px-4">
      <div className="container max-w-4xl mx-auto">
        <h2 className="text-4xl font-heading font-bold text-center text-secondary mb-2">
          ✨ ספירת העומר
        </h2>
        <p className="text-center text-muted-foreground mb-8">בחר נוסח וספור את העומר</p>

        <div className="flex justify-center gap-4 mb-8">
          <button
            onClick={() => setNusach("sfaradi")}
            className={`px-6 py-3 rounded-lg font-bold transition-all duration-300 ${
              nusach === "sfaradi"
                ? "bg-gradient-gold text-secondary shadow-gold"
                : "bg-muted text-muted-foreground hover:bg-cream-dark"
            }`}
          >
            נוסח ספרדי
          </button>
          <button
            onClick={() => setNusach("ashkenazi")}
            className={`px-6 py-3 rounded-lg font-bold transition-all duration-300 ${
              nusach === "ashkenazi"
                ? "bg-gradient-gold text-secondary shadow-gold"
                : "bg-muted text-muted-foreground hover:bg-cream-dark"
            }`}
          >
            נוסח אשכנזי
          </button>
        </div>

        <div className="grid grid-cols-7 gap-2 mb-8">
          {OMER_DATA.map((day) => (
            <button
              key={day.day}
              onClick={() => setSelectedDay(day.day)}
              className={`aspect-square rounded-lg flex items-center justify-center text-sm font-bold transition-all duration-200 ${
                selectedDay === day.day
                  ? "bg-gradient-gold text-secondary shadow-gold scale-110"
                  : "bg-card text-foreground hover:bg-cream-dark border border-border"
              }`}
            >
              {day.day}
            </button>
          ))}
        </div>

        {currentOmer && (
          <Card className="bg-card border-primary/30 shadow-gold-lg">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-heading text-secondary">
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
