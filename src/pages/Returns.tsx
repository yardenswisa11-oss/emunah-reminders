import { Link } from "react-router-dom";
import { ArrowRight, PackageCheck, RotateCcw, XCircle, Truck, AlertTriangle, Mail } from "lucide-react";

const Returns = () => {
  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-3xl mx-auto px-4 py-10" dir="rtl">
        <Link
          to="/shop"
          className="inline-flex items-center gap-1 text-sm text-primary hover:underline mb-6"
        >
          <ArrowRight className="w-4 h-4" />
          חזרה לחנות
        </Link>

        <h1 className="text-3xl sm:text-4xl font-heading font-bold text-gradient-gold mb-2">
          מדיניות החזרות וביטולים
        </h1>
        <p className="text-sm text-muted-foreground mb-8">
          עודכן לאחרונה: {new Date().toLocaleDateString("he-IL")}
        </p>

        <div className="prose prose-sm max-w-none text-foreground space-y-8">
          <section className="rounded-lg border border-gold/30 bg-gold/5 p-4">
            <p className="text-sm leading-relaxed m-0">
              מדיניות זו נערכת בהתאם ל<strong>חוק הגנת הצרכן, התשמ"א-1981</strong> ולתקנות הגנת הצרכן
              (ביטול עסקה), התשע"א-2010. בכל מקרה של סתירה — הוראות החוק גוברות.
            </p>
          </section>

          <section>
            <h2 className="flex items-center gap-2 text-xl font-heading font-bold text-foreground mb-3">
              <RotateCcw className="w-5 h-5 text-gold" />
              1. ביטול עסקה והחזרת מוצר
            </h2>
            <p>
              ניתן לבטל עסקה ולהחזיר מוצר בתוך <strong>14 ימים</strong> מיום קבלת המוצר או מיום קבלת
              מסמך פרטי העסקה — לפי המאוחר מביניהם.
            </p>
            <ul className="list-disc pr-5 space-y-1 mt-2">
              <li>המוצר יוחזר כשהוא <strong>שלם, נקי, ללא שימוש</strong> ובאריזתו המקורית.</li>
              <li>יש לצרף חשבונית או אישור הזמנה.</li>
              <li>ההחזר הכספי יבוצע באותו אמצעי תשלום, תוך עד 14 ימי עסקים.</li>
            </ul>
          </section>

          <section>
            <h2 className="flex items-center gap-2 text-xl font-heading font-bold text-foreground mb-3">
              <PackageCheck className="w-5 h-5 text-gold" />
              2. מוצר פגום או שונה מהמתואר
            </h2>
            <p>
              אם המוצר התקבל פגום, פגוע או שונה מהותית מהמתואר באתר — נחליף או נחזיר את התמורה במלואה,
              לרבות דמי המשלוח. יש ליצור קשר תוך <strong>48 שעות</strong> מקבלת המוצר ולצרף תמונות.
            </p>
          </section>

          <section>
            <h2 className="flex items-center gap-2 text-xl font-heading font-bold text-foreground mb-3">
              <XCircle className="w-5 h-5 text-gold" />
              3. מוצרים שלא ניתן להחזיר
            </h2>
            <ul className="list-disc pr-5 space-y-1">
              <li>מטפחות וכיסויי ראש שנעשה בהם שימוש, נכבסו או הוסרו מהאריזה ההיגיינית.</li>
              <li>מוצרים שיוצרו במיוחד עבור הלקוחה (תפירה אישית, רקמה בהזמנה).</li>
              <li>מוצרים על תווית מבצע/סייל מסוים — בכפוף לחוק.</li>
            </ul>
          </section>

          <section>
            <h2 className="flex items-center gap-2 text-xl font-heading font-bold text-foreground mb-3">
              <Truck className="w-5 h-5 text-gold" />
              4. דמי משלוח והחזרה
            </h2>
            <ul className="list-disc pr-5 space-y-1">
              <li>בביטול עסקה רגיל — דמי המשלוח לא יוחזרו, ועלות החזרת המוצר חלה על הלקוחה.</li>
              <li>במקרה של פגם או טעות מצידנו — אנו נשלם את עלות ההחזרה במלואה.</li>
              <li>ניתן לתאם איסוף שליח או החזרה לסניף דואר — בהתאם להנחיות שתישלחנה.</li>
            </ul>
          </section>

          <section>
            <h2 className="flex items-center gap-2 text-xl font-heading font-bold text-foreground mb-3">
              <AlertTriangle className="w-5 h-5 text-gold" />
              5. דמי ביטול
            </h2>
            <p>
              בהתאם לחוק, אנו רשאים לגבות דמי ביטול בשיעור של עד <strong>5% מערך העסקה או 100 ₪</strong>
              — הנמוך מביניהם — למעט במקרה של פגם או אי-התאמה.
            </p>
          </section>

          <section>
            <h2 className="flex items-center gap-2 text-xl font-heading font-bold text-foreground mb-3">
              <Mail className="w-5 h-5 text-gold" />
              6. כיצד לפתוח בקשה
            </h2>
            <p>
              ניתן לפתוח בקשת החזרה או ביטול דרך כפתור <strong>"תמיכה ופניות"</strong> בתחתית עמוד החנות,
              ולציין את מספר ההזמנה, סיבת ההחזרה ופרטי יצירת קשר. ניצור איתך קשר תוך יום עסקים.
            </p>
            <div className="mt-4">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-gold text-navy-deep font-medium hover:opacity-90 transition-opacity"
              >
                חזרה לחנות
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Returns;
