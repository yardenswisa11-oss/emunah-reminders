import { Card, CardContent } from "@/components/ui/card";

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

const RoshChodesh = () => {
  return (
    <section className="py-16 px-4 bg-card/50">
      <div className="container max-w-5xl mx-auto">
        <h2 className="text-4xl font-heading font-bold text-center text-secondary mb-2">
          🌙 ראש חודש
        </h2>
        <p className="text-center text-muted-foreground mb-10">
          החודשים העבריים ומשמעותם
        </p>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {MONTHS.map((month, i) => (
            <Card
              key={month.name}
              className="bg-card border-border hover:border-primary/50 hover:shadow-gold transition-all duration-300 hover:-translate-y-1 cursor-pointer group"
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              <CardContent className="p-5 text-center">
                <span className="text-4xl mb-3 block group-hover:scale-110 transition-transform">
                  {month.icon}
                </span>
                <h3 className="text-xl font-heading font-bold text-secondary mb-1">
                  {month.name}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {month.info}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Card className="bg-secondary text-secondary-foreground inline-block">
            <CardContent className="p-6">
              <p className="text-lg font-heading">
                🔔 הפעל התראות כדי לקבל תזכורת לפני כל ראש חודש
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
};

export default RoshChodesh;
