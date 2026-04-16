import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const SefiratTahara = () => {
  const [startDate, setStartDate] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [currentDay, setCurrentDay] = useState(0);
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("tahara_start_date");
    if (saved) {
      setStartDate(saved);
      setIsActive(true);
    }
  }, []);

  useEffect(() => {
    if (startDate) {
      const start = new Date(startDate);
      const now = new Date();
      const diffTime = now.getTime() - start.getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      setCurrentDay(Math.min(diffDays + 1, 8));
    }
  }, [startDate]);

  const handleStart = () => {
    const today = new Date().toISOString().split("T")[0];
    setStartDate(today);
    setIsActive(true);
    setCurrentDay(1);
    localStorage.setItem("tahara_start_date", today);
  };

  const handleReset = () => {
    setStartDate(null);
    setIsActive(false);
    setCurrentDay(0);
    localStorage.removeItem("tahara_start_date");
  };

  const isMikvehNight = currentDay >= 8;
  const daysRemaining = Math.max(0, 7 - currentDay);

  const getMikvehMessage = () => {
    if (!isActive) return "";
    if (isMikvehNight) return "🎉 הגיע זמן הטבילה במקווה! מזל טוב!";
    if (currentDay === 7) return "מחר בערב בע\"ה - ליל טבילה 🌙";
    return `נותרו עוד ${daysRemaining} ימים עד ליל הטבילה`;
  };

  return (
    <section className="py-16 px-4">
      <div className="container max-w-4xl mx-auto">
        <h2 className="text-4xl font-heading font-bold text-center text-secondary mb-2">
          🌸 ספירת טהרה
        </h2>
        <p className="text-center text-muted-foreground mb-2">
          ספירת שבעה נקיים עם תזכורת לטבילה במקווה
        </p>
        <button
          onClick={() => setShowInfo(!showInfo)}
          className="mx-auto block text-sm text-primary underline mb-6 hover:text-primary/80 transition"
        >
          {showInfo ? "הסתר הסבר" : "מהי ספירת טהרה?"}
        </button>

        {showInfo && (
          <Card className="bg-muted/30 border-primary/20 mb-6 animate-fade-in-up">
            <CardContent className="pt-5 text-sm text-foreground/70 leading-relaxed space-y-2">
              <p>
                על פי הלכות טהרת המשפחה, לאחר תום ימי הווסת, האישה סופרת <strong>שבעה ימים נקיים</strong>. 
                בכל יום היא בודקת שהיא נקייה.
              </p>
              <p>
                לאחר השלמת שבעת הימים הנקיים, האישה טובלת ב<strong>מקווה טהרה</strong> בליל היום השמיני.
              </p>
              <p className="text-primary font-medium">
                ⚠️ כלי זה הוא לתזכורת בלבד. לשאלות הלכתיות יש לפנות לרב מוסמך.
              </p>
            </CardContent>
          </Card>
        )}

        <Card className="bg-card border-primary/30 shadow-gold-lg">
          <CardHeader className="pb-4 text-center">
            <CardTitle className="text-xl font-heading text-secondary">
              {isActive ? "✨ ספירה פעילה" : "התחילי ספירה חדשה"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {!isActive ? (
              <div className="text-center space-y-4">
                <p className="text-muted-foreground text-sm">
                  לחצי כדי להתחיל את ספירת שבעה נקיים מהיום
                </p>
                <button
                  onClick={handleStart}
                  className="bg-gradient-gold text-secondary px-8 py-3 rounded-xl font-bold text-lg shadow-gold hover:shadow-gold-lg transition-all duration-300 hover:scale-105"
                >
                  🌸 התחלת ספירה
                </button>
              </div>
            ) : (
              <>
                {/* שבעה ימים */}
                <div className="grid grid-cols-7 gap-2">
                  {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                    const isCompleted = currentDay > day;
                    const isCurrent = currentDay === day;
                    return (
                      <div
                        key={day}
                        className={`flex flex-col items-center justify-center p-3 rounded-xl transition-all duration-300 ${
                          isCompleted
                            ? "bg-green-100 border-2 border-green-400 text-green-700"
                            : isCurrent
                            ? "bg-gradient-gold text-secondary border-2 border-primary shadow-gold animate-pulse"
                            : "bg-muted/50 text-muted-foreground border border-border"
                        }`}
                      >
                        <span className="text-lg font-bold">{day}</span>
                        <span className="text-[10px] mt-1">
                          {isCompleted ? "✓" : isCurrent ? "היום" : ""}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* סטטוס */}
                <div className={`text-center p-4 rounded-xl ${
                  isMikvehNight
                    ? "bg-green-50 border-2 border-green-400"
                    : "bg-muted/30 border border-border"
                }`}>
                  <p className={`font-bold text-lg ${
                    isMikvehNight ? "text-green-700" : "text-secondary"
                  }`}>
                    {getMikvehMessage()}
                  </p>
                  {startDate && (
                    <p className="text-xs text-muted-foreground mt-2">
                      תאריך התחלה: {new Date(startDate).toLocaleDateString("he-IL")}
                    </p>
                  )}
                </div>

                {/* תזכורות */}
                <div className="bg-muted/20 rounded-xl p-4 space-y-2">
                  <h4 className="font-heading font-bold text-secondary text-sm">🔔 תזכורות יומיות</h4>
                  <ul className="text-sm text-foreground/70 space-y-1 list-disc list-inside">
                    <li>לזכור לבדוק בבוקר ולפני השקיעה</li>
                    <li>ללבוש לבנים נקיים</li>
                    {currentDay === 7 && <li className="text-primary font-bold">מחר ליל טבילה - לקבוע תור למקווה! 🌙</li>}
                    {isMikvehNight && <li className="text-green-700 font-bold">הגיע הזמן! אפשר לטבול הלילה 🎉</li>}
                  </ul>
                </div>

                {/* הלכות מקוצרות */}
                <div className="bg-muted/20 rounded-xl p-4">
                  <h4 className="font-heading font-bold text-secondary text-sm mb-2">📖 הלכות בקצרה</h4>
                  <div className="grid sm:grid-cols-2 gap-3 text-sm text-foreground/70">
                    <div className="space-y-1">
                      <p className="font-medium text-secondary">הפסק טהרה:</p>
                      <p>בדיקה ביום האחרון של הווסת לפני השקיעה</p>
                    </div>
                    <div className="space-y-1">
                      <p className="font-medium text-secondary">בדיקות יומיות:</p>
                      <p>פעמיים ביום - בוקר ולפני השקיעה (לכתחילה)</p>
                    </div>
                    <div className="space-y-1">
                      <p className="font-medium text-secondary">לבנים:</p>
                      <p>לפרוס סדינים ולבנים לבנים ונקיים</p>
                    </div>
                    <div className="space-y-1">
                      <p className="font-medium text-secondary">ליל טבילה:</p>
                      <p>במוצאי היום השביעי - לאחר צאת הכוכבים</p>
                    </div>
                  </div>
                </div>

                {/* כפתור איפוס */}
                <div className="text-center pt-2">
                  <button
                    onClick={handleReset}
                    className="text-sm text-muted-foreground hover:text-destructive transition-colors underline"
                  >
                    איפוס ספירה
                  </button>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-4">
          💜 הכלי נועד לתזכורת בלבד. לכל שאלה הלכתית - פנו לרב מוסמך.
        </p>
      </div>
    </section>
  );
};

export default SefiratTahara;
