import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const Terms = () => {
  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-3xl mx-auto px-4 py-10" dir="rtl">
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-sm text-primary hover:underline mb-6"
        >
          <ArrowRight className="w-4 h-4" />
          חזרה לעמוד הראשי
        </Link>

        <h1 className="text-3xl sm:text-4xl font-heading font-bold text-gradient-gold mb-2">
          תקנון השימוש
        </h1>
        <p className="text-sm text-muted-foreground mb-8">
          עודכן לאחרונה: {new Date().toLocaleDateString("he-IL")}
        </p>

        <div className="prose prose-sm max-w-none text-foreground space-y-6">
          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">1. כללי</h2>
            <p>
              ברוכים הבאים לאפליקציית "באמונה שלמה" (להלן: "האפליקציה"). השימוש באפליקציה
              כפוף לתנאים המפורטים להלן. עצם השימוש מהווה הסכמה לתנאים אלה.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">2. מהות השירות</h2>
            <p>
              האפליקציה מספקת תוכן יהודי-רוחני: זמני תפילה, פרשת השבוע, תזכורות למצוות, שיעורי
              תורה משובצים מערוצי יוטיוב חיצוניים, וצ'אט ייעוץ הלכתי מבוסס בינה מלאכותית.
              התכנים נועדו ללימוד והעשרה בלבד.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              3. ייעוץ הלכתי וצ'אט בינה מלאכותית
            </h2>
            <p>
              צ'אט ההלכה מבוסס על מודל בינה מלאכותית והתשובות אינן מהוות פסק הלכה. <strong>לפסיקה
              למעשה יש לפנות לרב מוסמך</strong>. האפליקציה אינה אחראית לכל החלטה המבוססת על תשובות הצ'אט.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              4. זכויות יוצרים ותכנים חיצוניים
            </h2>
            <p>
              שיעורי התורה משובצים ישירות מערוצי היוטיוב הרשמיים של הרבנים. כל הזכויות
              שמורות לבעלי הערוצים. האפליקציה אינה מאחסנת את התוכן ואינה טוענת לבעלות עליו.
              במידה ובעל זכויות מבקש להסיר תוכן — נא לפנות אלינו ונסיר אותו מיידית.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              5. רישום ופרטיות
            </h2>
            <p>
              חלק מהפיצ'רים (כגון תזכורות אישיות) דורשים הרשמה. הנתונים נשמרים באופן מאובטח
              ומשמשים רק למתן השירות. לא נעביר את פרטי המשתמש לצד שלישי ללא הסכמה.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">6. התראות</h2>
            <p>
              ההתראות מבוססות על הרשאות הדפדפן/המכשיר. המשתמש יכול לכבותן בכל עת דרך
              הגדרות הדפדפן או דרך כפתור "כבי את כל התזכורות" באפליקציה.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              7. הגבלת אחריות
            </h2>
            <p>
              השירות ניתן כמות שהוא ("AS IS"). איננו אחראים לדיוק זמני התפילה, ללוח השנה
              או לכל תוכן אחר. באחריות המשתמש לאמת מידע קריטי מול גורם מוסמך.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">8. שינויים</h2>
            <p>
              אנו רשאים לעדכן את התקנון מעת לעת. שימוש מתמשך לאחר עדכון מהווה הסכמה לשינויים.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">9. יצירת קשר</h2>
            <p>
              לכל שאלה, בקשה או פנייה בנושא התקנון או זכויות יוצרים — ניתן לפנות אלינו דרך
              עמוד הראשי של האפליקציה.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Terms;
