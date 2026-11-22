import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { SeoHelmet } from "@/components/SeoHelmet";
import { SHOP_EMAIL, SHOP_EMAIL_HREF } from "@/lib/contact";

const Accessibility = () => {
  return (
    <div className="min-h-screen bg-background">
      <SeoHelmet
        title="הצהרת נגישות | באמונה שלמה"
        description="הצהרת הנגישות של באמונה שלמה — המחויבות להנגשת השירות לכלל הציבור, כולל אנשים עם מוגבלויות."
        path="/accessibility"
      />
      <div className="container max-w-3xl mx-auto px-4 py-10" dir="rtl">
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-sm text-primary hover:underline mb-6"
        >
          <ArrowRight className="w-4 h-4" />
          חזרה לעמוד הראשי
        </Link>

        <h1 className="text-3xl sm:text-4xl font-heading font-bold text-gradient-gold mb-2">
          הצהרת נגישות
        </h1>
        <p className="text-sm text-muted-foreground mb-8">
          עודכן לאחרונה: {new Date().toLocaleDateString("he-IL")}
        </p>

        <div className="prose prose-sm max-w-none text-foreground space-y-6">
          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              מחויבות לנגישות
            </h2>
            <p>
              אפליקציית "באמונה שלמה" מחויבת להנגיש את שירותיה לכלל הציבור, לרבות אנשים עם
              מוגבלויות, בהתאם לחוק שוויון זכויות לאנשים עם מוגבלות (תשנ"ח-1998) ולתקנות
              הנגישות לשירות (תשע"ג-2013).
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              רמת התאמה
            </h2>
            <p>
              האפליקציה שואפת לעמוד בתקן הישראלי ת"י 5568 ברמת AA, התואם להנחיות WCAG 2.1
              של ארגון ה-W3C.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              התאמות שבוצעו
            </h2>
            <ul className="list-disc pr-5 space-y-1">
              <li>תמיכה מלאה בקריאת מסך ובניווט במקלדת</li>
              <li>ניגודיות צבעים תואמת תקן (AA)</li>
              <li>טקסטים חלופיים (alt) לתמונות ואייקונים משמעותיים</li>
              <li>כותרות סמנטיות (h1-h6) ומבנה עמוד הגיוני</li>
              <li>תמיכה בכיווניות RTL מלאה לעברית</li>
              <li>אפשרות הגדלת טקסט ללא שבירת עיצוב</li>
              <li>תוויות ברורות לכפתורים ולשדות טופס</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              חלקים שעדיין בתהליך הנגשה
            </h2>
            <p>
              סרטוני יוטיוב משובצים — הכתוביות והנגישות תלויות בערוץ המקור. תוכן שנוצר על ידי
              בינה מלאכותית בצ'אט — אנו פועלים לוודא קריאות ופורמט נגיש.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              דרכי פנייה לרכז הנגישות
            </h2>
            <p>
              נתקלת בבעיית נגישות? נשמח לטפל בזה במהירות. ניתן לפנות אלינו במייל{" "}
              <a href={SHOP_EMAIL_HREF} className="text-gold underline underline-offset-4" dir="ltr">{SHOP_EMAIL}</a>
              {" "}או דרך כפתור "תמיכה ופניות", ולציין: תיאור התקלה, הדף שבו התרחשה, וסוג הטכנולוגיה המסייעת
              שבשימוש (אם רלוונטי).
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              נשתדל לחזור עם מענה תוך 7 ימי עסקים.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              עדכון ההצהרה
            </h2>
            <p>
              הצהרת נגישות זו מתעדכנת מעת לעת בהתאם לשיפורים שמתבצעים באפליקציה ולתקנות
              העדכניות.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Accessibility;
