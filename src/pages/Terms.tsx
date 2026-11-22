import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { SeoHelmet } from "@/components/SeoHelmet";
import { SHOP_EMAIL, SHOP_EMAIL_HREF } from "@/lib/contact";

const Terms = () => {
  const location = useLocation();
  const fromGiveaway =
    location.hash === "#giveaway" ||
    (typeof document !== "undefined" && /\/(giveaway|win)/.test(document.referrer));

  return (
    <div className="min-h-screen bg-background">
      <SeoHelmet
        title="תקנון השימוש | באמונה שלמה"
        description="תנאי השימוש באתר ובאפליקציה של באמונה שלמה — מטפחות מעוצבות, תוכן תורני ושירותי קהילה."
        path="/terms"
      />
      <div className="container max-w-3xl mx-auto px-4 py-10" dir="rtl">
        <Link
          to={fromGiveaway ? "/giveaway" : "/"}
          className="inline-flex items-center gap-1 text-sm text-primary hover:underline mb-6"
        >
          <ArrowRight className="w-4 h-4" />
          {fromGiveaway ? "חזרה לדף ההגרלה" : "חזרה לעמוד הראשי"}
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
              האפליקציה מציגה תוכן שיווקי ומידע על מוצרי המותג "באמונה שלמה" — מטפחות מעוצבות,
              וכן מאפשרת רכישה מקוונת והשתתפות בקמפיינים והגרלות.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              3. זכויות יוצרים
            </h2>
            <p>
              כל הזכויות בתכנים, בתמונות ובסרטונים המוצגים באפליקציה שמורות למותג או לבעלי
              הזכויות הרלוונטיים. במידה ובעל זכויות מבקש להסיר תוכן — נא לפנות אלינו ונסיר אותו מיידית.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              4. רישום ופרטיות
            </h2>
            <p>
              חלק מהפיצ'רים (כגון תזכורות אישיות) דורשים הרשמה. הנתונים נשמרים באופן מאובטח
              ומשמשים רק למתן השירות. לא נעביר את פרטי המשתמש לצד שלישי ללא הסכמה.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">5. התראות</h2>
            <p>
              ההתראות מבוססות על הרשאות הדפדפן/המכשיר. המשתמש יכול לכבותן בכל עת דרך
              הגדרות הדפדפן או דרך ההגדרות באפליקציה.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              6. הגבלת אחריות
            </h2>
            <p>
              השירות ניתן כמות שהוא ("AS IS"). איננו אחראים לזמינות מלאה של השירות או לדיוק
              מלא של התכנים המוצגים.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">7. שינויים</h2>
            <p>
              אנו רשאים לעדכן את התקנון מעת לעת. שימוש מתמשך לאחר עדכון מהווה הסכמה לשינויים.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">8. יצירת קשר</h2>
            <p>
              לכל שאלה, בקשה או פנייה בנושא התקנון או זכויות יוצרים — ניתן לפנות אלינו במייל{" "}
              <a href={SHOP_EMAIL_HREF} className="text-gold underline underline-offset-4" dir="ltr">{SHOP_EMAIL}</a>
              {" "}או דרך כפתור "תמיכה ופניות" בתחתית האתר.
            </p>
          </section>

          <section id="giveaway" className="scroll-mt-24">
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              9. תקנון ההגרלה — הגרלת חודש אוגוסט
            </h2>
            <ul className="list-disc pr-5 space-y-1">
              <li>עורכת ההגרלה: "באמונה שלמה" — מטפחות מעוצבות.</li>
              <li>הפרס: מטפחת מעוצבת אחת (הדגם ייבחר על ידי עורכת ההגרלה). הפרס אינו ניתן להמרה בכסף או במוצר אחר.</li>
              <li>תקופת ההשתתפות: עד 31.8.2026 בשעה 23:59.</li>
              <li>
                תנאי השתתפות: שיתוף סרטון ההגרלה בטיקטוק או באינסטגרם, כתיבת תגובה "אני",
                תיוג חברה אחת בתגובות ומעקב אחר החשבון באותה רשת.
              </li>
              <li>ההשתתפות חינם, ללא חובת רכישה, ומיועדת למשתתפות מגיל 18 ומעלה (או באישור הורה/אפוטרופוס).</li>
              <li>הזוכה תיבחר באופן אקראי מבין המשתתפות העומדות בכל התנאים, ותקבל הודעה בהודעה פרטית ברשת שבה השתתפה.</li>
              <li>אם לא ניתן ליצור קשר עם הזוכה תוך 7 ימים, תיבחר זוכה חלופית.</li>
              <li>המשלוח לזוכה בישראל בלבד, על חשבון עורכת ההגרלה.</li>
              <li>ההגרלה אינה מנוהלת, ממומנת או קשורה בדרך כלשהי ל-TikTok או ל-Instagram/Meta.</li>
              <li>עורכת ההגרלה רשאית לשנות את תנאי ההגרלה או לבטלה מכל סיבה, בהודעה בעמוד זה.</li>
            </ul>
          </section>

        </div>
      </div>
    </div>
  );
};

export default Terms;
