import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { LogIn, Lock } from "lucide-react";

interface Reminder {
  title: string;
  description: string;
  icon: string;
  category: "daily" | "weekly" | "monthly" | "yearly";
}

const REMINDERS: Reminder[] = [
  // יומי
  { title: "קריאת שמע בזמן", description: "תזכורת לקריאת שמע של שחרית לפני סוף זמנה (מגן אברהם / גר\"א)", icon: "🌅", category: "daily" },
  { title: "תפילת מנחה", description: "תזכורת לתפילת מנחה לפני השקיעה", icon: "🌤️", category: "daily" },
  { title: "תפילת ערבית", description: "תזכורת לתפילת ערבית אחרי צאת הכוכבים", icon: "🌙", category: "daily" },
  { title: "תיקון חצות", description: "תזכורת לאמירת תיקון חצות בחצות הלילה", icon: "🕛", category: "daily" },
  { title: "ברכת המזון", description: "תזכורת לברך ברכת המזון בכוונה אחרי סעודה עם לחם", icon: "🍞", category: "daily" },

  // שבועי
  { title: "הדלקת נרות שבת", description: "תזכורת להדלקת נרות 18-40 דקות לפני השקיעה בערב שבת", icon: "🕯️", category: "weekly" },
  { title: "פרשת השבוע", description: "תזכורת לקריאת שניים מקרא ואחד תרגום לפני שבת", icon: "📜", category: "weekly" },
  { title: "הבדלה", description: "תזכורת להבדלה במוצאי שבת אחרי צאת הכוכבים", icon: "🍷", category: "weekly" },
  { title: "סעודה שלישית", description: "תזכורת לסעודה שלישית בשבת אחר הצהריים", icon: "🥖", category: "weekly" },

  // חודשי
  { title: "ברכת הלבנה", description: "תזכורת לברכת הלבנה בין ג' לט\"ו בכל חודש עברי, במוצאי שבת", icon: "🌕", category: "monthly" },
  { title: "יום כיפור קטן", description: "תזכורת לתפילת יום כיפור קטן בערב ראש חודש", icon: "📖", category: "monthly" },
  { title: "ראש חודש", description: "תזכורת לתפילת מוסף והלל בראש חודש", icon: "🌑", category: "monthly" },

  // שנתי - צומות
  { title: "צום גדליה", description: "ג' בתשרי - תזכורת יום לפני הצום", icon: "⚡", category: "yearly" },
  { title: "צום עשרה בטבת", description: "י' בטבת - תזכורת לצום על חורבן ירושלים", icon: "⚡", category: "yearly" },
  { title: "תענית אסתר", description: "י\"ג באדר - תזכורת לצום לפני פורים", icon: "⚡", category: "yearly" },
  { title: "צום י\"ז בתמוז", description: "תזכורת לתחילת ימי בין המצרים", icon: "⚡", category: "yearly" },
  { title: "צום תשעה באב", description: "תזכורת להכנות לצום ולסעודה מפסקת", icon: "⚡", category: "yearly" },

  // שנתי - חגים ומועדים
  { title: "סליחות", description: "תזכורת לתקופת הסליחות לפני ראש השנה (ספרדים מר\"ח אלול, אשכנזים ממוצ\"ש לפני ר\"ה)", icon: "📯", category: "yearly" },
  { title: "כפרות", description: "תזכורת לכפרות בערב יום כיפור", icon: "🐓", category: "yearly" },
  { title: "ארבעת המינים", description: "תזכורת להכין לולב, אתרוג, הדס וערבה לפני סוכות", icon: "🌿", category: "yearly" },
  { title: "הושענא רבה", description: "תזכורת לתיקון ליל הושענא רבה ואמירת תהילים", icon: "🌿", category: "yearly" },
  { title: "חנוכה - הדלקת נרות", description: "תזכורת להדלקת נרות חנוכה בזמן - בשקיעה או בצאת הכוכבים", icon: "🕎", category: "yearly" },
  { title: "משלוח מנות ומתנות לאביונים", description: "תזכורת למצוות פורים", icon: "🎭", category: "yearly" },
  { title: "בדיקת חמץ", description: "תזכורת לבדיקת חמץ בליל י\"ד בניסן", icon: "🔍", category: "yearly" },
  { title: "ספירת העומר", description: "תזכורת יומית לספירת העומר בין פסח לשבועות", icon: "✨", category: "yearly" },
  { title: "תיקון ליל שבועות", description: "תזכורת ללימוד כל הלילה בליל שבועות", icon: "📚", category: "yearly" },
  { title: "משיב הרוח / טל", description: "תזכורת להתחלת אמירת 'משיב הרוח ומוריד הגשם' בשמיני עצרת ו'מוריד הטל' בפסח", icon: "🌧️", category: "yearly" },
  { title: "ותן טל ומטר", description: "תזכורת להתחיל לומר 'ותן טל ומטר' בז' במרחשוון (בארץ ישראל)", icon: "💧", category: "yearly" },
];

const CATEGORY_INFO: Record<string, { label: string; icon: string }> = {
  daily: { label: "יומי", icon: "☀️" },
  weekly: { label: "שבועי", icon: "📅" },
  monthly: { label: "חודשי", icon: "🌙" },
  yearly: { label: "שנתי - חגים וצומות", icon: "🗓️" },
};

const CATEGORY_ORDER: Array<"daily" | "weekly" | "monthly" | "yearly"> = ["daily", "weekly", "monthly", "yearly"];

const RemindersSection = () => {
  const { user } = useAuth();
  const [enabledReminders, setEnabledReminders] = useState<Set<string>>(new Set());

  const toggle = (title: string) => {
    setEnabledReminders((prev) => {
      const next = new Set(prev);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });
  };

  const enableAll = () => {
    setEnabledReminders(new Set(REMINDERS.map((r) => r.title)));
  };

  return (
    <section className="py-16 px-4 bg-card/50">
      <div className="container max-w-5xl mx-auto">
        <h2 className="text-4xl font-heading font-bold text-center text-secondary mb-2">
          🔔 תזכורות יהודיות
        </h2>
        <p className="text-center text-muted-foreground mb-4">
          בחר אילו תזכורות תרצה לקבל - תפילות, צומות, חגים ועוד
        </p>

        {!user ? (
          <Card className="max-w-xl mx-auto border-primary/40 shadow-gold-lg bg-gradient-to-b from-card to-primary/5">
            <CardContent className="p-8 text-center">
              <Lock className="w-12 h-12 mx-auto mb-4 text-primary" />
              <h3 className="text-2xl font-heading font-bold text-secondary mb-3">
                התראות אישיות זמינות רק למשתמשות רשומות
              </h3>
              <p className="text-muted-foreground mb-6">
                כדי לקבל תזכורות אישיות לתפילות, צומות וחגים - יש להירשם תחילה. ההרשמה מהירה וללא סיסמה ✨
              </p>
              <Link to="/auth">
                <button className="inline-flex items-center gap-2 bg-gradient-gold text-secondary font-bold px-8 py-4 rounded-lg text-lg shadow-gold-lg hover:shadow-gold transition-all duration-300 hover:scale-105">
                  <LogIn className="w-5 h-5" />
                  כניסה / הרשמה
                </button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="text-center mb-10">
              <button
                onClick={enableAll}
                className="bg-gradient-gold text-secondary font-bold px-6 py-2.5 rounded-lg shadow-gold hover:shadow-gold-lg transition-all duration-300 hover:scale-105 text-sm"
              >
                ✅ הפעל את כל התזכורות
              </button>
            </div>

        {CATEGORY_ORDER.map((catKey) => {
          const catInfo = CATEGORY_INFO[catKey];
          const items = REMINDERS.filter((r) => r.category === catKey);
          return (
            <div key={catKey} className="mb-10">
              <h3 className="text-2xl font-heading font-bold text-secondary mb-4 flex items-center gap-2">
                <span>{catInfo.icon}</span> {catInfo.label}
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {items.map((reminder) => {
                  const isOn = enabledReminders.has(reminder.title);
                  return (
                    <Card
                      key={reminder.title}
                      onClick={() => toggle(reminder.title)}
                      className={`cursor-pointer transition-all duration-300 hover:-translate-y-0.5 ${
                        isOn
                          ? "border-primary shadow-gold bg-card"
                          : "border-border bg-card hover:border-primary/30"
                      }`}
                    >
                      <CardContent className="p-4 flex items-start gap-3">
                        <span className="text-2xl mt-0.5">{reminder.icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <h4 className="font-heading font-bold text-secondary text-sm truncate">
                              {reminder.title}
                            </h4>
                            <div
                              className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center text-xs transition-all ${
                                isOn
                                  ? "bg-gradient-gold text-secondary"
                                  : "border-2 border-border"
                              }`}
                            >
                              {isOn && "✓"}
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {reminder.description}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          );
        })}

            {enabledReminders.size > 0 && (
              <div className="text-center mt-6">
                <p className="text-primary font-bold text-lg mb-2">
                  ✅ בחרת {enabledReminders.size} תזכורות
                </p>
                <p className="text-sm text-muted-foreground">
                  הפעל התראות דפדפן כדי לקבל את התזכורות בזמן
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default RemindersSection;
