import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Category = "all" | "zivug" | "parnasa" | "refua" | "shalom" | "yeladim" | "shemirah";

interface Segula {
  title: string;
  description: string;
  source: string;
  category: Category;
  icon: string;
}

const SEGULOT: Segula[] = [
  {
    title: "אמירת שיר השירים",
    description: "קריאת שיר השירים בערב שבת היא סגולה גדולה לזיווג. מובא בספרים הקדושים שהקורא שיר השירים בכוונה מעורר רחמי שמים למציאת זיווגו.",
    source: "בן איש חי",
    category: "zivug",
    icon: "💍",
  },
  {
    title: "הדלקת נר לרבי מאיר בעל הנס",
    description: 'הדלקת נר ואמירת "אלהא דמאיר ענני" היא סגולה ידועה לפרנסה ולישועה בכל עת צרה.',
    source: "מסורת עם ישראל",
    category: "parnasa",
    icon: "💰",
  },
  {
    title: "אמירת פיטום הקטורת",
    description: "אמירת פיטום הקטורת מתוך קלף בכוונה היא סגולה לפרנסה בשפע. מובא בזוהר הקדוש שאין לך דבר חביב לפני הקב\"ה כקטורת.",
    source: "זוהר הקדוש",
    category: "parnasa",
    icon: "🌿",
  },
  {
    title: "תהילים פרק כ׳",
    description: "אמירת מזמור כ׳ בתהילים שבע פעמים היא סגולה לרפואה שלמה. יש לאומרו בכוונה גדולה עבור החולה.",
    source: "ספר סגולות ישראל",
    category: "refua",
    icon: "💊",
  },
  {
    title: "ברכת כהנים בכוונה",
    description: "לעמוד בשקט ובכוונה בזמן ברכת כהנים ולכוון שה' יברך אותך - סגולה גדולה לשלום בית.",
    source: "שולחן ערוך",
    category: "shalom",
    icon: "🏠",
  },
  {
    title: "פרשת המן",
    description: 'קריאת פרשת המן (שמות טז) ביום שלישי פרשת בשלח - סגולה מפי רבי מנחם מנדל מרימנוב לפרנסה.',
    source: "רבי מנחם מנדל מרימנוב",
    category: "parnasa",
    icon: "🍞",
  },
  {
    title: "תהילים פרק קכ״ז",
    description: '"שיר המעלות לשלמה" - סגולה עצומה לזרע של קיימא ולפקידת עקרות. יש לאומרו ארבעים יום ברציפות.',
    source: "ספרי המקובלים",
    category: "yeladim",
    icon: "👶",
  },
  {
    title: "נטילת ידיים בכוונה",
    description: "נטילת ידיים שחרית כהלכה עם כוונה מסירה כוחות רעים ומביאה שמירה על האדם כל היום.",
    source: "שולחן ערוך",
    category: "shemirah",
    icon: "🛡️",
  },
  {
    title: "תפילת חנה",
    description: "אמירת תפילת חנה (שמואל א פרק א) בכוונה רבה - סגולה לזיווג הגון ולפקידת עקרות.",
    source: "מדרש רבה",
    category: "zivug",
    icon: "🙏",
  },
  {
    title: "צדקה לפני תפילה",
    description: "נתינת צדקה לפני כל תפילה פותחת שערי שמים ומסוגלת לרפואה שלמה של הגוף והנפש.",
    source: "בעל שם טוב",
    category: "refua",
    icon: "❤️",
  },
  {
    title: "אמירת נשמת כל חי",
    description: "אמירת נשמת כל חי בכוונה גדולה בשבת - סגולה לשלום בית ולהרמוניה בין בני הזוג.",
    source: "ספרי חסידות",
    category: "shalom",
    icon: "🕊️",
  },
  {
    title: "קריאת שמע על המיטה",
    description: "קריאת שמע על המיטה עם כוונה מלאה - שמירה מכל רע ומפחדי הלילה, ומביאה שינה שקטה.",
    source: "שולחן ערוך",
    category: "shemirah",
    icon: "🌙",
  },
];

const CATEGORIES: { key: Category; label: string; icon: string }[] = [
  { key: "all", label: "הכל", icon: "✨" },
  { key: "zivug", label: "זיווג", icon: "💍" },
  { key: "parnasa", label: "פרנסה", icon: "💰" },
  { key: "refua", label: "רפואה", icon: "💊" },
  { key: "shalom", label: "שלום בית", icon: "🏠" },
  { key: "yeladim", label: "ילדים", icon: "👶" },
  { key: "shemirah", label: "שמירה", icon: "🛡️" },
];

const Segulot = () => {
  const [activeCategory, setActiveCategory] = useState<Category>("all");

  const filtered = activeCategory === "all"
    ? SEGULOT
    : SEGULOT.filter((s) => s.category === activeCategory);

  return (
    <section className="py-16 px-4">
      <div className="container max-w-5xl mx-auto">
        <h2 className="text-4xl font-heading font-bold text-center text-foreground mb-2">
          📿 סגולות קדושות
        </h2>
        <p className="text-center text-muted-foreground mb-8">
          סגולות מפי גדולי ישראל לכל עת ולכל צורך
        </p>

        <div className="flex flex-wrap justify-center gap-3 mb-10">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              onClick={() => setActiveCategory(cat.key)}
              className={`px-5 py-2.5 rounded-full font-medium transition-all duration-300 text-sm ${
                activeCategory === cat.key
                  ? "bg-gradient-gold text-foreground shadow-gold"
                  : "bg-card text-muted-foreground border border-border hover:border-primary/40"
              }`}
            >
              {cat.icon} {cat.label}
            </button>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {filtered.map((segula, i) => (
            <Card
              key={segula.title}
              className="bg-card border-border hover:border-primary/40 hover:shadow-gold transition-all duration-300"
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              <CardHeader className="pb-2">
                <CardTitle className="text-xl font-heading text-foreground flex items-center gap-2">
                  <span className="text-2xl">{segula.icon}</span>
                  {segula.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-foreground/80 leading-relaxed mb-3">
                  {segula.description}
                </p>
                <p className="text-sm text-primary font-medium">
                  📖 מקור: {segula.source}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Segulot;
