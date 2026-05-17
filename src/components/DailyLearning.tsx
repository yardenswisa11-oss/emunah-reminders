import { useMemo, useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  BookOpen,
  Scroll,
  Sparkles,
  Heart,
  Check,
  ChevronLeft,
  ChevronRight,
  Calendar,
} from "lucide-react";

type TopicKey = "halacha" | "mussar" | "emunah" | "parasha";

interface DailyTopic {
  key: TopicKey;
  label: string;
  icon: typeof BookOpen;
  color: string;
}

const TOPICS: DailyTopic[] = [
  { key: "halacha", label: "הלכה יומית", icon: Scroll, color: "from-amber-500/30" },
  { key: "mussar", label: "מוסר ומידות", icon: Heart, color: "from-rose-500/30" },
  { key: "emunah", label: "אמונה וביטחון", icon: Sparkles, color: "from-purple-500/30" },
  { key: "parasha", label: "מעיון בפרשה", icon: BookOpen, color: "from-emerald-500/30" },
];

interface Lesson {
  title: string;
  source: string;
  intro: string;
  body: string[];
  takeaway: string;
}

// Rotating content pool — selected by day of year so all users see same lesson per day
const LESSONS: Record<TopicKey, Lesson[]> = {
  halacha: [
    {
      title: "ברכות השחר — סדר הקימה",
      source: "שולחן ערוך אורח חיים, סימן א-ו",
      intro: "כיצד פותחים את היום על פי ההלכה?",
      body: [
        "מיד עם הקיצה אומרים 'מודה אני לפניך' — אפילו לפני נטילת ידיים, כי אין בה שם ה'.",
        "נוטלים ידיים שלוש פעמים לסירוגין מהכלי, כדי להעביר את 'רוח הטומאה' מהלילה.",
        "מברכים 'אשר יצר' אחרי שימוש בנוחיות, ו'אלוקי נשמה' על החזרת הנשמה.",
        "סדר ברכות השחר נועד להודות על כל פרט יומיומי שאנו רגילים לקחת כמובן מאליו.",
      ],
      takeaway: "כל בוקר הוא בריאה חדשה. הברכות הופכות את השגרה למפגש עם הבורא.",
    },
    {
      title: "דיני נטילת ידיים לסעודה",
      source: "שולחן ערוך אורח חיים, סימן קנח",
      intro: "מתי ואיך נוטלים ידיים לפת?",
      body: [
        "נוטלים ידיים על כל פת מחמשת מיני דגן שיש בה לפחות כביצה.",
        "הכלי צריך להיות שלם, מחזיק רביעית (86 מ\"ל לפחות), ובלי חורים.",
        "נוטלים שלוש פעמים על יד ימין ושלוש על שמאל, או פעמיים על כל יד.",
        "מברכים 'על נטילת ידיים' לפני הניגוב, ולא מדברים עד אחרי ברכת המוציא.",
      ],
      takeaway: "הסעודה היא 'מזבח קטן' — מתחילים אותה בקדושה ובטהרה.",
    },
    {
      title: "הלכות שמירת הלשון",
      source: "חפץ חיים, הלכות לשון הרע",
      intro: "מהו לשון הרע ומה כוללת ההלכה?",
      body: [
        "לשון הרע הוא סיפור גנותו של חבר — גם אם הדברים אמת.",
        "האיסור חל גם על שמיעה: אסור להאמין ללשון הרע, רק 'לחוש' כדי להיזהר.",
        "רכילות היא להעביר דברים בין אדם לחבירו ('פלוני אמר עליך כך').",
        "ההיתר ל'תועלת' מותנה בשבעה תנאים — לא להחליט לבד.",
      ],
      takeaway: "מילה אחת יכולה לבנות עולם או לחרב אותו. השתיקה היא סייג לחכמה.",
    },
    {
      title: "ברכת המזון — חיוב מהתורה",
      source: "דברים ח, י · שולחן ערוך סימן קפג",
      intro: "ברכת המזון היא מצוות עשה מן התורה.",
      body: [
        "'ואכלת ושבעת וברכת' — חיוב לברך אחרי אכילת פת לשובע.",
        "מברכים בישיבה, עם כיסוי לשולחן וכוס יין לסעודות שבת וחג.",
        "ארבע ברכות: הזן, הארץ, ירושלים (מהתורה), והטוב והמטיב (מדרבנן).",
        "טוב לברך מתוך סידור, באיטיות ובכוונה — לזכור מי נתן את האוכל.",
      ],
      takeaway: "ההודיה אחרי האוכל היא תיקון לחטא האכילה הראשון.",
    },
    {
      title: "כיבוד אב ואם",
      source: "שולחן ערוך יורה דעה, סימן רמ",
      intro: "מצוה גדולה ויסודית בתורה.",
      body: [
        "כיבוד — לאכיל, להשקות, להלביש ולהוציא ולהכניס.",
        "מורא — לא לעמוד במקומו, לא לסתור דבריו ולא לקרוא בשמו.",
        "החיוב חל גם אחרי מות ההורים — לימוד תורה לעילוי נשמתם, אמירת קדיש.",
        "כיבוד הורים שווה לכיבוד שמיים — שלושה שותפים יש באדם.",
      ],
      takeaway: "כל מילה טובה להורים — קומה בכתר השכינה.",
    },
  ],
  mussar: [
    {
      title: "כוחה של ענווה",
      source: "מסילת ישרים, פרק כב",
      intro: "הענווה היא יסוד כל המידות הטובות.",
      body: [
        "ענווה אמיתית אינה השפלה עצמית, אלא הכרה במקור הכוחות — הכל מאת הבורא.",
        "משה רבנו 'עניו מכל אדם' — ידע בדיוק מי הוא, ועדיין השפיל עצמו.",
        "המתגאה — כאילו דוחק רגלי השכינה, כי 'אין אני והוא יכולים לדור'.",
        "תרגול יומי: לפני שמתפללים, לחשוב 'מי אני שאעמוד לפני מלך מלכי המלכים'.",
      ],
      takeaway: "מי שמקטין עצמו — הקב\"ה מגדיל אותו.",
    },
    {
      title: "סבלנות — מבחן האדם",
      source: "אבות דרבי נתן, פרק א",
      intro: "כעס משווה אדם לעובד עבודה זרה.",
      body: [
        "הכעס נובע מתחושה שמגיע לי משהו — וזו גאווה מוסווית.",
        "עצה מעשית: לפני שמגיבים — לנשום שלוש נשימות ולספור עד עשר.",
        "הכעסן מאבד את חכמתו, את כבודו ואת בריאותו.",
        "מי שמתאפק — נוחלים שני עולמות, העולם הזה והעולם הבא.",
      ],
      takeaway: "כל פעם שאת שותקת ברגע של כעס — את בונה את עצמך מחדש.",
    },
    {
      title: "שמחה — תרופה לנפש",
      source: "ליקוטי מוהר\"ן, תורה כד",
      intro: "מצווה גדולה להיות בשמחה תמיד.",
      body: [
        "השמחה היא לא תלוית-נסיבות — היא בחירה.",
        "רבי נחמן: 'תמצא תמיד נקודה טובה בעצמך — וממנה תשמח'.",
        "העצבות פותחת פתח לכל המידות הרעות, השמחה סוגרת אותם.",
        "תרגול: בכל יום לכתוב שלושה דברים שאת מודה עליהם.",
      ],
      takeaway: "מצוה גדולה להיות בשמחה תמיד — היא המפתח לישועה.",
    },
    {
      title: "אהבת חינם",
      source: "נצח ישראל למהר\"ל",
      intro: "החורבן בא בגלל שנאת חינם — והגאולה תבוא באהבת חינם.",
      body: [
        "לא לחפש את החסרונות בזולת, אלא את המעלות הנסתרות.",
        "כל יהודי הוא 'חלק אלוק ממעל' — לאהוב אותו זה לאהוב את הבורא.",
        "ביקורת בונה — רק כשנובעת מאהבה, ורק בארבע עיניים.",
        "תרגול יומי: לחשוב על אדם שקשה איתך — ולמצוא בו דבר טוב אחד.",
      ],
      takeaway: "אהבת ישראל היא הדרך הקצרה ביותר לבית המקדש.",
    },
    {
      title: "כוחה של תפילה",
      source: "חובות הלבבות, שער הביטחון",
      intro: "תפילה משנה את האדם המתפלל.",
      body: [
        "תפילה היא לא 'בקשה' אלא 'מפגש' — דיבור אישי עם הבורא.",
        "ההלכה: לפחות פעם ביום לדבר עם ה' בלשון שלך, מהלב.",
        "תפילה משנה גזירות — כי היא משנה את האדם, וההשגחה מותאמת לאדם.",
        "אפילו כשלא 'מרגישים' — התפילה פועלת. הגוף מקדש את הנפש.",
      ],
      takeaway: "כל מילה של תפילה — נצח של אור.",
    },
  ],
  emunah: [
    {
      title: "'הכל לטובה' — לא סיסמה",
      source: "ברכות ס, ב",
      intro: "האמונה האמיתית — לראות יד ה' בכל דבר.",
      body: [
        "רבי עקיבא: 'כל דעביד רחמנא — לטב עביד' — כל מה שעושה הבורא לטובה.",
        "לפעמים הטובה מתגלה אחרי שנים, ולפעמים רק בעולם הבא.",
        "ההבדל בין צדיק לרשע: הצדיק מודה גם על הרע, הרשע כופר גם על הטוב.",
        "תרגול: בכל אירוע 'רע' לעצור ולשאול 'מה ה' רוצה ללמד אותי כאן'.",
      ],
      takeaway: "אין מקרים — יש רק השגחה פרטית מדויקת לכל פרט.",
    },
    {
      title: "ביטחון אמיתי בהשם",
      source: "חובות הלבבות, שער הביטחון",
      intro: "ביטחון הוא מנוחת הנפש בידיעה שה' אתי.",
      body: [
        "מי שבטוח בה' — לא תלוי בבני אדם ולא נשבר משינויים.",
        "ההשתדלות נצרכת — אבל היא לא הסיבה, רק 'כלי' להשפעה.",
        "מה שנגזר לך — יגיע אליך גם בלי מאבק; מה שלא — לא יגיע גם עם מאבק.",
        "סימן לביטחון: שינה רגועה בלילה, גם כשהכל נראה לא ברור.",
      ],
      takeaway: "השלך על ה' יהבך והוא יכלכלך — ההבטחה הזאת היא אמיתית.",
    },
    {
      title: "תפילה כשאין כוח",
      source: "ליקוטי הלכות, ברסלב",
      intro: "דווקא ברגע החלש — התפילה הכי חזקה.",
      body: [
        "כשאין מילים — מספיק לבכות, להתאנח, לומר 'אבא'.",
        "הקב\"ה אוהב את התפילות הפשוטות יותר מנוסחים מהודרים.",
        "לא צריך 'להרגיש' כדי להתפלל — אלא להתפלל כדי להרגיש.",
        "כל מילה של תפילה נצחית — נשמרת אצל הבורא לעד.",
      ],
      takeaway: "אין דבר העומד בפני הרצון — ובפני התפילה.",
    },
    {
      title: "פרנסה — בידי שמיים",
      source: "ביצה טז, א",
      intro: "כל מזונותיו של אדם קצובים לו מראש השנה.",
      body: [
        "אדם לא יכול 'להרוויח' יותר ממה שנגזר — ולא יכול לאבד פחות.",
        "ההשתדלות היא חובה — אבל בגבולות הכשרות, היושר והזמן למשפחה.",
        "מי שעובד בשבת או רומה — אינו מרוויח, אלא מקבל את חלקו מקלל.",
        "המעשרות — סגולה בדוקה לפרנסה: 'עשר בשביל שתתעשר'.",
      ],
      takeaway: "ה' הוא הזן והמפרנס — אנחנו רק כלי קיבול.",
    },
    {
      title: "התחדשות — כל יום מחדש",
      source: "מהר\"ל, נצח ישראל",
      intro: "הבריאה מתחדשת בכל רגע.",
      body: [
        "'המחדש בטובו בכל יום תמיד מעשה בראשית' — לא דימוי, אלא מציאות.",
        "אם נכשלת אתמול — היום את אדם חדש, עם הזדמנות חדשה.",
        "תשובה אפשרית בכל רגע — אפילו רגע לפני המוות.",
        "הקב\"ה לא מחכה שתהיי 'מושלמת' — הוא מחכה שתחזרי.",
      ],
      takeaway: "כל בוקר היא תחילת חיים חדשים — אל תיתני לאתמול לכבול אותך.",
    },
  ],
  parasha: [
    {
      title: "פתיחת הפרשה — מבט פנימי",
      source: "פירוש הרמב\"ן על התורה",
      intro: "כל פרשה היא לא רק סיפור — היא הוראה לחיים.",
      body: [
        "התורה היא 'חיים' — לא היסטוריה. כל מילה רלוונטית לעכשיו.",
        "כדאי לקרוא את הפרשה לפחות פעמיים בשבוע — שניים מקרא ואחד תרגום.",
        "לחפש בכל פרשה מסר אחד אישי שניתן ליישם בחיים השבוע.",
        "המדרשים והרש\"י פותחים את הרבדים הפנימיים שמעבר לפשט.",
      ],
      takeaway: "הפרשה היא מכתב אישי מהבורא — לקרוא ולחיות אותה.",
    },
    {
      title: "האבות — אבות העולם",
      source: "בראשית רבה",
      intro: "מעשי אבות — סימן לבנים.",
      body: [
        "אברהם — חסד והכנסת אורחים. כל אחד יכול לפתח את המידה הזו.",
        "יצחק — גבורה ותפילה. הגבורה האמיתית היא לכבוש את היצר.",
        "יעקב — אמת ולימוד תורה. 'תיתן אמת ליעקב'.",
        "האבות הניחו את ה'גנים הרוחניים' שמועברים בנו עד היום.",
      ],
      takeaway: "כשאת מחפשת כוח — תזכרי שאת בת אבות הקדושים.",
    },
    {
      title: "יציאת מצרים — בכל דור",
      source: "הגדה של פסח",
      intro: "'בכל דור ודור חייב אדם לראות עצמו כאילו הוא יצא ממצרים'.",
      body: [
        "מצרים = מצרים = מקומות הצרים שלי. כל פעם שאני יוצאת מהגבול שלי — יציאת מצרים.",
        "השעבוד הוא לא רק פיזי — גם השעבוד ליצר, להרגלים, לפחדים.",
        "הגאולה מתחילה ב'ויאנחו' — בהכרה שצריך לצאת.",
        "פסח — 'פה סח' — הדיבור הוא הגאולה. לדבר עם ה', לדבר עם עצמי.",
      ],
      takeaway: "אין שעבוד שאין ממנו יציאה — רק צריך להתחיל לזעוק.",
    },
    {
      title: "מתן תורה — חתונה נצחית",
      source: "שמות יט · תנחומא",
      intro: "הר סיני היה החתונה בין כנסת ישראל לבורא.",
      body: [
        "התורה היא 'כתובה' — שטר הברית הנצחי בינינו לבין הבורא.",
        "כל פעם שלומדים תורה — מחדשים את חוויית מתן תורה.",
        "'נעשה ונשמע' — קודם מקבלים, אחר כך מבינים. זה היסוד.",
        "התורה ניתנה במדבר — שכל אחד יוכל לזכות בה, בלי בעלות.",
      ],
      takeaway: "כל לימוד תורה — הוא דיבור ישיר עם הבורא.",
    },
    {
      title: "המשכן — בית בלב",
      source: "שמות כה, ח",
      intro: "'ועשו לי מקדש ושכנתי בתוכם' — בתוכם, ולא בתוכו.",
      body: [
        "כל יהודי הוא משכן — צריך לבנות בלב מקום לשכינה.",
        "התרומות למשכן באו 'מאת כל איש אשר ידבנו לבו' — לא בכפייה.",
        "פרטי הכלים מקבילים לכלים שבנפש: ארון = שכל, מנורה = רגש, מזבח = רצון.",
        "כשאני מנקה את הלב — אני בונה את בית המקדש.",
      ],
      takeaway: "בית המקדש לא חרב באמת — הוא מחכה להיבנות בליבך.",
    },
  ],
};

const dayOfYear = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
};

const todayKey = () => new Date().toISOString().slice(0, 10);

const STORAGE_DONE = "daily_learning_done_v1";

const DailyLearning = () => {
  const [activeTopic, setActiveTopic] = useState<TopicKey>("halacha");
  const [done, setDone] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_DONE);
      if (raw) setDone(JSON.parse(raw));
    } catch {}
  }, []);

  const lesson = useMemo(() => {
    const pool = LESSONS[activeTopic];
    const day = dayOfYear();
    return pool[day % pool.length];
  }, [activeTopic]);

  const doneKey = `${todayKey()}_${activeTopic}`;
  const isDone = !!done[doneKey];

  const toggleDone = () => {
    const next = { ...done, [doneKey]: !isDone };
    setDone(next);
    try {
      localStorage.setItem(STORAGE_DONE, JSON.stringify(next));
    } catch {}
  };

  const doneCount = TOPICS.filter((t) => done[`${todayKey()}_${t.key}`]).length;

  const goPrev = () => {
    const i = TOPICS.findIndex((t) => t.key === activeTopic);
    setActiveTopic(TOPICS[(i - 1 + TOPICS.length) % TOPICS.length].key);
  };
  const goNext = () => {
    const i = TOPICS.findIndex((t) => t.key === activeTopic);
    setActiveTopic(TOPICS[(i + 1) % TOPICS.length].key);
  };

  const dateStr = new Date().toLocaleDateString("he-IL", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <section
      id="daily-learning"
      className="px-4 py-8 max-w-4xl mx-auto scroll-mt-24"
    >
      {/* Header */}
      <div className="text-center mb-5">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-gold text-navy-deep font-bold text-xs tracking-widest shadow-gold mb-3">
          <BookOpen className="w-4 h-4" />
          דף לימוד יומי
        </div>
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-gradient-gold mb-2">
          ✦ כל יום — אור חדש של תורה ✦
        </h2>
        <p className="text-sm text-warm-white/75 flex items-center justify-center gap-2">
          <Calendar className="w-4 h-4 text-gold" />
          {dateStr}
        </p>
      </div>

      {/* Topic tabs */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        {TOPICS.map((t) => {
          const Icon = t.icon;
          const isActive = t.key === activeTopic;
          const tDone = !!done[`${todayKey()}_${t.key}`];
          return (
            <button
              key={t.key}
              onClick={() => setActiveTopic(t.key)}
              className={cn(
                "relative flex flex-col items-center gap-1 p-2 rounded-xl border transition-all",
                isActive
                  ? "bg-gradient-gold/20 border-gold shadow-gold"
                  : "bg-card/40 border-border hover:border-gold/50"
              )}
            >
              <div
                className={cn(
                  "relative w-10 h-10 rounded-full flex items-center justify-center",
                  tDone
                    ? "bg-gradient-gold"
                    : isActive
                    ? "bg-gold/20 border border-gold/50"
                    : "bg-black/30 border border-gold/30"
                )}
              >
                <Icon
                  className={cn(
                    "w-5 h-5",
                    tDone ? "text-navy-deep" : "text-gold"
                  )}
                />
                {tDone && (
                  <Check
                    className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-gold rounded-full text-navy-deep p-0.5"
                    strokeWidth={3}
                  />
                )}
              </div>
              <span className="text-[10px] sm:text-xs font-bold text-foreground leading-tight text-center">
                {t.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Lesson card */}
      <Card className="relative overflow-hidden border-0 bg-gradient-night shadow-gold-lg">
        <div className="absolute inset-0 rounded-lg border border-gold/40 pointer-events-none" />
        <div className="absolute inset-[3px] rounded-lg border border-gold/20 pointer-events-none" />
        <div className="absolute -top-16 -right-16 w-48 h-48 bg-gold/15 rounded-full blur-3xl" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 h-[2px] w-32 bg-gradient-to-r from-transparent via-gold to-transparent" />

        <div className="relative p-6 sm:p-8">
          {/* Navigation arrows */}
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={goPrev}
              aria-label="קודם"
              className="p-2 rounded-full bg-black/40 border border-gold/30 text-gold hover:bg-black/60 active:scale-90 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <p className="text-xs font-bold text-gold tracking-[0.2em] uppercase">
              ✦ {TOPICS.find((t) => t.key === activeTopic)?.label} ✦
            </p>
            <button
              onClick={goNext}
              aria-label="הבא"
              className="p-2 rounded-full bg-black/40 border border-gold/30 text-gold hover:bg-black/60 active:scale-90 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <h3
            className="font-display text-2xl sm:text-3xl font-bold text-white mb-1 text-center"
            style={{ textShadow: "0 2px 8px rgba(0,0,0,0.6)" }}
          >
            {lesson.title}
          </h3>
          <p className="text-center text-xs text-gold/80 mb-5 italic">
            {lesson.source}
          </p>

          {/* Intro */}
          <div className="mb-5 p-4 rounded-lg bg-gradient-to-br from-gold/10 to-transparent border border-gold/30">
            <p
              className="font-display text-base sm:text-lg text-white leading-relaxed"
              style={{ textShadow: "0 1px 4px rgba(0,0,0,0.5)" }}
            >
              {lesson.intro}
            </p>
          </div>

          {/* Body — numbered points */}
          <ol className="space-y-3 mb-5">
            {lesson.body.map((p, i) => (
              <li
                key={i}
                className="flex gap-3 p-3 rounded-lg bg-black/30 border border-gold/20"
              >
                <span className="shrink-0 w-7 h-7 rounded-full bg-gradient-gold text-navy-deep font-bold text-sm flex items-center justify-center shadow-gold">
                  {i + 1}
                </span>
                <p className="text-sm sm:text-base text-warm-white/95 leading-relaxed">
                  {p}
                </p>
              </li>
            ))}
          </ol>

          {/* Takeaway */}
          <div className="mb-5 p-4 rounded-lg bg-black/40 border border-gold/40">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-gold" />
              <span className="text-xs font-bold text-gold uppercase tracking-wider">
                המסר היומי
              </span>
            </div>
            <p
              className="font-display text-base sm:text-lg text-gold leading-relaxed"
              style={{ textShadow: "0 1px 4px rgba(0,0,0,0.5)" }}
            >
              {lesson.takeaway}
            </p>
          </div>

          {/* Done button */}
          <button
            onClick={toggleDone}
            className={cn(
              "w-full py-3 rounded-lg font-bold text-sm transition-all active:scale-95 flex items-center justify-center gap-2",
              isDone
                ? "bg-gradient-gold text-navy-deep shadow-gold"
                : "bg-black/40 text-gold border-2 border-gold/40 hover:bg-black/60"
            )}
          >
            {isDone ? (
              <>
                <Check className="w-4 h-4" strokeWidth={3} /> ✦ למדתי היום ✦
              </>
            ) : (
              "סמני שלמדתי"
            )}
          </button>
        </div>

        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[2px] w-32 bg-gradient-to-r from-transparent via-gold to-transparent" />
      </Card>

      {doneCount > 0 && (
        <p className="mt-3 text-center text-xs text-gold font-semibold">
          ✦ למדת {doneCount} מתוך 4 תחומים היום ✦
        </p>
      )}
    </section>
  );
};

export default DailyLearning;
