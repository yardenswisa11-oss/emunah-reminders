import { Link } from "@/lib/router-compat";
import { ArrowRight } from "lucide-react";

const Privacy = () => {
  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-3xl mx-auto px-4 py-10" dir="rtl">
        <Link
          to="/app"
          className="inline-flex items-center gap-1 text-sm text-primary hover:underline mb-6"
        >
          <ArrowRight className="w-4 h-4" />
          חזרה לעמוד הראשי
        </Link>

        <h1 className="text-3xl sm:text-4xl font-heading font-bold text-gradient-gold mb-2">
          מדיניות פרטיות
        </h1>
        <p className="text-sm text-muted-foreground mb-8">
          עודכן לאחרונה: {new Date().toLocaleDateString("he-IL")}
        </p>

        <div className="prose prose-sm max-w-none text-foreground space-y-6">
          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">1. כללי</h2>
            <p>
              אנו ב"באמונה שלמה" (להלן: "האפליקציה" או "האתר") מכבדים את פרטיות המשתמשים
              ומחויבים להגן על המידע האישי הנמסר על ידם. מדיניות זו מפרטת איזה מידע נאסף,
              כיצד הוא נאסף, לאילו מטרות הוא משמש וכיצד הוא נשמר. השימוש באפליקציה מהווה
              הסכמה למדיניות הפרטיות.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              2. איזה מידע נאסף
            </h2>
            <ul className="list-disc pr-6 space-y-1">
              <li>
                <strong>מידע שמסרת ביוזמתך:</strong> שם, כתובת דוא"ל, סיסמה (מוצפנת),
                ופרטים שתבחרי/תבחר להזין בעת רישום או יצירת קשר.
              </li>
              <li>
                <strong>מידע אוטומטי:</strong> כתובת IP, סוג דפדפן ומכשיר, מערכת הפעלה,
                שעת כניסה ופעולות באפליקציה — לצרכים סטטיסטיים ותפעוליים.
              </li>
              <li>
                <strong>מידע מקומי:</strong> העדפות שתבחר/י (כגון אזור הדלקת נרות, אתגרים
                שסומנו, פרקי תהילים שנקראו) נשמרים במכשירך באמצעות localStorage.
              </li>
              <li>
                <strong>מידע על רכישות:</strong> בעת רכישה בחנות, נאסף מידע הנדרש לביצוע
                ההזמנה. פרטי תשלום מעובדים על ידי ספקי סליקה חיצוניים מוסמכים בלבד
                ואינם נשמרים אצלנו.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              3. מטרות השימוש במידע
            </h2>
            <ul className="list-disc pr-6 space-y-1">
              <li>הפעלת האפליקציה ושיפור חוויית המשתמש.</li>
              <li>זיהוי המשתמש, ניהול חשבונו ושמירת העדפותיו.</li>
              <li>שליחת עדכונים, תזכורות ותכנים תורניים (ניתן להסיר את ההסכמה בכל עת).</li>
              <li>טיפול בפניות, תקלות ושירות לקוחות.</li>
              <li>עמידה בדרישות חוקיות וניתוח סטטיסטי אנונימי.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              4. עוגיות (Cookies) וטכנולוגיות דומות
            </h2>
            <p>
              האפליקציה עושה שימוש בעוגיות וב-localStorage לצורך תפעול תקין, שמירת התחברות
              ושיפור הביצועים. ניתן לחסום עוגיות דרך הגדרות הדפדפן, אך הדבר עלול לפגוע
              בחוויית השימוש.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              5. שיתוף מידע עם צדדים שלישיים
            </h2>
            <p>
              איננו מוכרים או משכירים מידע אישי. מידע עשוי להימסר רק לספקי שירות הפועלים
              עבורנו (אחסון, סליקה, שליחת דוא"ל, אנליטיקה) ובכפוף להתחייבותם לסודיות,
              או כאשר נדרש על פי חוק או צו שיפוטי.
            </p>
            <p className="mt-3">
              <strong>פרסום ומדידת רכישות (Meta — פייסבוק ואינסטגרם, ו-Google):</strong> באתר אנו משתמשים
              בתגי Google, ובעמודי החנות גם בפיקסל של Meta, כדי למדוד כניסות לעמודים, צפייה במוצרים, הוספה לעגלה,
              תחילת הזמנה והזמנות שנשלחו (כולל סכום ההזמנה), כדי לשפר את הפרסום ולהציג מודעות רלוונטיות
              (רימרקטינג). נשלחים מזהה דפדפן ועוגיות פרסום, כתובת העמוד ופרטי המוצר — לא שם, טלפון,
              כתובת או פרטי תשלום. פיקסל Meta אינו פועל בעמודי האפליקציה, ההתחברות והניהול. לגולשות מהאיחוד
              האירופי, בריטניה, שווייץ וקנדה, וכן בדפדפן ששולח Global Privacy Control, הפיקסל אינו מופעל כלל.
              לבקשה להפסקת מעקב או למחיקת מידע אפשר לפנות אלינו בדוא"ל.
            </p>
            <p className="mt-3">
              <strong>צפייה בחוויית הגלישה (Microsoft Clarity):</strong> בעמודי החנות בלבד אנו משתמשים
              ב-Microsoft Clarity, כלי של מיקרוסופט שמראה כיצד מבקרות גוללות, היכן לוחות ואילו חלקים
              בעמוד קשים לשימוש. נרשמים פעולות בעמוד, רוחב/גובה מסך, סוג דפדפן ומכשיר, וכתובת העמוד —
              לא שם, טלפון, כתובת, דוא"ל או פרטי תשלום, ושדות הזנה מוסתרים. הכלי אינו פועל בעמודי
              האפליקציה, ההתחברות והניהול, ובאיחוד האירופי, בריטניה, שווייץ וקנדה — או בדפדפן ששולח
              Global Privacy Control — הוא מופעל רק לאחר הסכמה.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              6. אבטחת מידע
            </h2>
            <p>
              אנו נוקטים באמצעי אבטחה מקובלים בתעשייה (הצפנה, אימות, הרשאות גישה מוגבלות)
              כדי להגן על המידע מפני גישה בלתי מורשית, אובדן או שיבוש. עם זאת, לא ניתן
              להבטיח הגנה מוחלטת ברשת האינטרנט.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              7. זכויות המשתמש
            </h2>
            <p>
              בהתאם לחוק הגנת הפרטיות, התשמ"א-1981, עומדת לך הזכות לעיין במידע השמור
              עליך, לבקש לתקנו או למחקו, וכן לבטל הרשמה לקבלת דיוורים. לבקשות יש לפנות
              באמצעות עמוד יצירת הקשר באפליקציה.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              8. שמירת מידע
            </h2>
            <p>
              המידע נשמר למשך הזמן הנדרש למימוש מטרות איסופו, או כפי שמחויב על פי דין.
              לאחר מכן יימחק או יהפוך לאנונימי.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              9. קטינים
            </h2>
            <p>
              האפליקציה אינה מיועדת לאיסוף מידע מקטינים מתחת לגיל 14 ללא אישור הורה או
              אפוטרופוס.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              10. שינויים במדיניות
            </h2>
            <p>
              אנו רשאים לעדכן את מדיניות הפרטיות מעת לעת. המשך השימוש באפליקציה לאחר
              עדכון מהווה הסכמה לתנאים המעודכנים.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-heading font-bold text-foreground mb-2">
              11. יצירת קשר
            </h2>
            <p>
              לשאלות, בקשות או הערות בנוגע למדיניות הפרטיות ניתן לפנות אלינו דרך עמוד
              יצירת הקשר באפליקציה.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Privacy;
