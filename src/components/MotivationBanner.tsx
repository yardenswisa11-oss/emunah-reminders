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
    <section id="motivation" className="px-4 py-8 max-w-4xl mx-auto">
      <Card className="relative overflow-hidden border-0 bg-gradient-night shadow-gold-lg animate-fade-in-up">
        {/* Ornate gold border frame */}
        <div className="absolute inset-0 rounded-lg border border-gold/40 pointer-events-none" />
        <div className="absolute inset-[3px] rounded-lg border border-gold/20 pointer-events-none" />

        {/* Divine glow accents */}
        <div className="absolute -top-16 -left-16 w-48 h-48 bg-gold/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-16 -right-16 w-48 h-48 bg-royal-purple/30 rounded-full blur-3xl" />

        {/* Top decorative line */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 h-[2px] w-32 bg-gradient-to-r from-transparent via-gold to-transparent" />

        <div className="relative p-6 sm:p-8 flex items-start gap-5">
          <div className="flex-shrink-0 relative">
            <div className="absolute inset-0 bg-gold/40 rounded-full blur-md animate-pulse-glow" />
            <div className="relative w-14 h-14 rounded-full bg-gradient-gold flex items-center justify-center shadow-divine animate-float">
              <Icon className="w-7 h-7 text-navy-deep" />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-gold tracking-[0.2em] uppercase mb-3 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
              ✦ {ctx.greeting} ✦
            </p>
            <p
              className="font-display text-xl sm:text-2xl font-semibold text-white leading-relaxed"
              style={{ textShadow: "0 2px 8px rgba(0,0,0,0.6)" }}
            >
              {quote}
            </p>
          </div>
        </div>

        {/* Bottom decorative line */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[2px] w-32 bg-gradient-to-r from-transparent via-gold to-transparent" />
      </Card>
    </section>
  );
};

export default MotivationBanner;
