import { useEffect, useState } from "react";
import { Sparkles, Sun, Moon, Star } from "lucide-react";
import { Card } from "@/components/ui/card";

const MORNING_QUOTES = [
  "בוקר טוב! 'מודה אני לפניך... שהחזרת בי נשמתי' — כל יום מתנה חדשה ✨",
  "כל יום הוא עולם בפני עצמו, צאי לדרך עם חיוך ואמונה 🌅",
  "'פתח לי שערי צדק' — היום מלא הזדמנויות לטוב",
  "תפילתך הבוקר פותחת שערים בשמים 🙏",
];
const AFTERNOON_QUOTES = [
  "צהריים טובים! קחי רגע לנשום ולהודות על כל הברכות 💫",
  "'אשרי יושבי ביתך' — כל מעשה קטן הוא קומה בבית הקדושה",
  "באמצע היום — זכרי שאת אהובה ומלווה תמיד 💛",
  "'עבדו את ה' בשמחה' — חיוך אחד מאיר עולם",
];
const EVENING_QUOTES = [
  "ערב טוב! 'הפורש סוכת שלום' — שבי, נשמי, סלחי לעצמך 🌙",
  "סיכום יום: על מה את אסירת תודה הערב? ⭐",
  "'בידך אפקיד רוחי' — מסרי את היום לבורא ותנוחי בשלווה",
  "כל שעה של תפילה היא נצח של אור 🕯️",
];
const NIGHT_QUOTES = [
  "לילה טוב! 'המפיל חבלי שינה' — שינה מתוקה ומבורכת 🌌",
  "ספרי יום ובחרי דבר טוב אחד שעשית — זה מספיק 💫",
  "'בידך אפקיד רוחי' — לילה של מנוחה אמיתית",
];

const getTimeContext = () => {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return { period: "morning" as const, icon: Sun, greeting: "בוקר אור", quotes: MORNING_QUOTES };
  if (h >= 12 && h < 17) return { period: "afternoon" as const, icon: Sparkles, greeting: "צהריים מבורכים", quotes: AFTERNOON_QUOTES };
  if (h >= 17 && h < 21) return { period: "evening" as const, icon: Star, greeting: "ערב טוב", quotes: EVENING_QUOTES };
  return { period: "night" as const, icon: Moon, greeting: "לילה טוב", quotes: NIGHT_QUOTES };
};

const MotivationBanner = () => {
  const [ctx, setCtx] = useState(getTimeContext());
  const [quote, setQuote] = useState("");

  useEffect(() => {
    const c = getTimeContext();
    setCtx(c);
    // Daily-stable random pick
    const day = new Date().toDateString();
    const seed = day.length + c.period.length;
    setQuote(c.quotes[seed % c.quotes.length]);

    const interval = setInterval(() => {
      const newCtx = getTimeContext();
      if (newCtx.period !== ctx.period) {
        setCtx(newCtx);
        setQuote(newCtx.quotes[(day.length + newCtx.period.length) % newCtx.quotes.length]);
      }
    }, 60_000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const Icon = ctx.icon;

  return (
    <section id="motivation" className="px-4 py-6 max-w-4xl mx-auto">
      <Card className="relative overflow-hidden border-primary/30 bg-gradient-to-br from-primary/10 via-card to-accent/10 shadow-gold animate-fade-in-up">
        <div className="absolute -top-8 -left-8 w-32 h-32 bg-primary/10 rounded-full blur-2xl" />
        <div className="absolute -bottom-8 -right-8 w-32 h-32 bg-accent/10 rounded-full blur-2xl" />
        <div className="relative p-5 sm:p-6 flex items-start gap-4">
          <div className="flex-shrink-0 w-12 h-12 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold animate-float">
            <Icon className="w-6 h-6 text-primary-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-primary mb-1">{ctx.greeting} 💛</p>
            <p className="text-base sm:text-lg font-heading text-secondary leading-relaxed">
              {quote}
            </p>
          </div>
        </div>
      </Card>
    </section>
  );
};

export default MotivationBanner;
