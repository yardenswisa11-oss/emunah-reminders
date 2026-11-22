import { Link } from "react-router-dom";
import { useRef } from "react";
import { ArrowRight, PackageCheck, RotateCcw, XCircle, MapPin, AlertTriangle, Mail, LifeBuoy } from "lucide-react";
import FeedbackButton, { type FeedbackButtonHandle } from "@/components/FeedbackButton";
import { SeoHelmet } from "@/components/SeoHelmet";
import { SHOP_EMAIL, SHOP_EMAIL_HREF } from "@/lib/contact";

const Returns = () => {
  const feedbackRef = useRef<FeedbackButtonHandle>(null);

  return (
    <div className="min-h-screen bg-background">
      <SeoHelmet
        title="מדיניות החזרות | באמונה שלמה"
        description="מדיניות ביטולים, החזרות והחלפות בחנות באמונה שלמה — מטפחות פרימיום בעבודת יד."
        path="/returns"
      />
      <div className="container max-w-3xl mx-auto px-4 py-10" dir="rtl">
        <Link
          to="/shop"
          className="inline-flex items-center gap-1 text-sm text-primary hover:underline mb-6"
        >
          <ArrowRight className="w-4 h-4" />
          חזרה לחנות
        </Link>

        <h1 className="text-3xl sm:text-4xl font-heading font-bold text-gradient-gold mb-2">
          מדיניות ביטולים, החזרות והחלפות
        </h1>
        <p className="text-sm text-muted-foreground mb-8">
          עודכן לאחרונה: {new Date().toLocaleDateString("he-IL")}
        </p>

        <div className="prose prose-sm max-w-none text-foreground space-y-8">
          <section className="rounded-lg border border-gold/30 bg-gold/5 p-4">
            <p className="text-sm leading-relaxed m-0">
              לקוח/ה רשאי/ת לבטל עסקה בהתאם להוראות <strong>חוק הגנת הצרכן, התשמ"א–1981</strong> והתקנות שהותקנו מכוחו.
            </p>
          </section>

          <section>
            <h2 className="flex items-center gap-2 text-xl font-heading font-bold text-foreground mb-3">
              <RotateCcw className="w-5 h-5 text-gold" />
              ביטול עסקה
            </h2>
            <ul className="list-disc pr-5 space-y-2">
              <li>
                בקשת ביטול עסקה ניתן להגיש בתוך <strong>14 ימים</strong> מיום קבלת המוצר, באמצעות פנייה לשירות הלקוחות של החנות.
              </li>
              <li>
                במקרה של ביטול עסקה שלא עקב פגם במוצר או אי-התאמה להזמנה, ייגבו דמי ביטול בשיעור של <strong>5% ממחיר העסקה או 100 ₪</strong>, לפי הנמוך מביניהם, בהתאם להוראות החוק.
              </li>
              <li>
                החזר כספי יבוצע לאמצעי התשלום שבו בוצעה העסקה, בניכוי דמי הביטול ועלויות המשלוח, ככל שהדבר מותר על פי דין.
              </li>
              <li>
                לאחר אישור בקשת ההחזרה, יימסרו ללקוחה הנחיות לביצוע ההחזרה. החזרת המוצר תתבצע בהתאם להנחיות שיימסרו על ידי בית העסק, ועלות משלוח/איסוף המוצר, ככל שתידרש, תחול על הלקוחה, בכפוף להוראות הדין. במקרה של מוצר פגום או אי־התאמה, יחולו הוראות הדין.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="flex items-center gap-2 text-xl font-heading font-bold text-foreground mb-3">
              <PackageCheck className="w-5 h-5 text-gold" />
              החזרת המוצר
            </h2>
            <p>
              החזרת המוצר תתבצע על ידי הלקוח/ה לכתובת העסק ב<strong>יבנאל</strong>, כשהמוצר חדש, לא נעשה בו שימוש, הוא במצבו המקורי, בצירוף האריזה המקורית והוכחת רכישה.
            </p>
          </section>

          <section>
            <h2 className="flex items-center gap-2 text-xl font-heading font-bold text-foreground mb-3">
              <XCircle className="w-5 h-5 text-gold" />
              מטעמי היגיינה
            </h2>
            <p>
              לא ניתן להחזיר או להחליף כיסויי ראש שנעשה בהם שימוש, נלבשו, כובסו, נפגמו או שהוסרו מהם התוויות המקוריות, אלא במקרה של פגם במוצר או אי-התאמה להזמנה.
            </p>
          </section>

          <section>
            <h2 className="flex items-center gap-2 text-xl font-heading font-bold text-foreground mb-3">
              <AlertTriangle className="w-5 h-5 text-gold" />
              מוצר פגום או אי-התאמה
            </h2>
            <ul className="list-disc pr-5 space-y-2">
              <li>
                במידה והתקבל מוצר פגום או מוצר שאינו תואם את ההזמנה, יש לפנות לשירות הלקוחות בתוך <strong>7 ימים</strong> ממועד קבלת המוצר.
              </li>
              <li>
                לאחר בדיקת הפנייה, ובכפוף להוראות הדין, יינתן ללקוח/ה לפי העניין מוצר חלופי, תיקון, או החזר כספי מלא.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="flex items-center gap-2 text-xl font-heading font-bold text-foreground mb-3">
              <Mail className="w-5 h-5 text-gold" />
              יצירת קשר
            </h2>
            <p>
              לשאלות, בקשות ביטול, החזרות או החלפות ניתן לפנות לשירות הלקוחות:
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="font-medium">שליחת פנייה:</span>
              <button
                type="button"
                onClick={() => feedbackRef.current?.open()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-gold text-navy-deep font-medium hover:opacity-90 transition-opacity"
              >
                <LifeBuoy className="w-4 h-4" />
                פתיחת תיבת תמיכה
              </button>
            </div>
            <p className="mt-4 flex flex-wrap items-center gap-2">
              <Mail className="w-4 h-4 text-gold" />
              <span className="font-medium">מייל:</span>
              <a href={SHOP_EMAIL_HREF} className="text-gold underline underline-offset-4" dir="ltr">{SHOP_EMAIL}</a>
            </p>
            <p className="mt-4 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-gold" />
              <span><strong>כתובת להחזרת מוצרים:</strong> יבנאל, ישראל.</span>
            </p>
          </section>

          <section className="rounded-lg border border-gold/20 bg-muted/30 p-4">
            <p className="text-sm leading-relaxed m-0">
              האמור במדיניות זו כפוף להוראות חוק הגנת הצרכן, התשמ"א–1981, והתקנות שהותקנו מכוחו. בכל מקרה של סתירה בין הוראות מדיניות זו לבין הוראות הדין, יגברו הוראות הדין.
            </p>
          </section>
        </div>

        {/* Hidden trigger — opened programmatically from the link above */}
        <FeedbackButton ref={feedbackRef} variant="support" hideTrigger />
      </div>
    </div>
  );
};

export default Returns;
