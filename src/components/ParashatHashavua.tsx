import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Parasha {
  name: string;
  book: string;
  reference: string;
  summary: string;
  haftara: { sfaradi: string; ashkenazi: string };
}

const PARSHIOT: Record<string, Parasha[]> = {
  "בראשית": [
    { name: "בראשית", book: "בראשית", reference: "א:א - ו:ח", summary: "בריאת העולם בששת ימים, אדם וחוה בגן עדן, חטא עץ הדעת, קין והבל, עשרת הדורות מאדם עד נח.", haftara: { sfaradi: "ישעיהו מב:ה - מג:י", ashkenazi: "ישעיהו מב:ה - מב:כא" } },
    { name: "נח", book: "בראשית", reference: "ו:ט - יא:לב", summary: "המבול, תיבת נח, הברית עם הקשת, בני נח, מגדל בבל ופיזור העמים.", haftara: { sfaradi: "ישעיהו נד:א - נה:ה", ashkenazi: "ישעיהו נד:א - נד:י" } },
    { name: "לך לך", book: "בראשית", reference: "יב:א - יז:כז", summary: "אברהם יוצא לארץ כנען, ירידה למצרים, הפרדות מלוט, ברית בין הבתרים, הגר וישמעאל, ברית המילה.", haftara: { sfaradi: "ישעיהו מ:כז - מא:טז", ashkenazi: "ישעיהו מ:כז - מא:טז" } },
    { name: "וירא", book: "בראשית", reference: "יח:א - כב:כד", summary: "שלושת המלאכים, הפיכת סדום, לידת יצחק, גירוש הגר, עקידת יצחק.", haftara: { sfaradi: "מלכים ב ד:א - ד:לז", ashkenazi: "מלכים ב ד:א - ד:לז" } },
    { name: "חיי שרה", book: "בראשית", reference: "כג:א - כה:יח", summary: "מות שרה, קניית מערת המכפלה, שליחת אליעזר למצוא אשה ליצחק, רבקה, מות אברהם.", haftara: { sfaradi: "מלכים א א:א - א:לא", ashkenazi: "מלכים א א:א - א:לא" } },
    { name: "תולדות", book: "בראשית", reference: "כה:יט - כח:ט", summary: "לידת עשו ויעקב, מכירת הבכורה, יצחק בגרר, ברכת יצחק ליעקב, בריחת יעקב.", haftara: { sfaradi: "מלאכי א:א - ב:ז", ashkenazi: "מלאכי א:א - ב:ז" } },
    { name: "ויצא", book: "בראשית", reference: "כח:י - לב:ג", summary: "חלום הסולם, יעקב אצל לבן, נישואיו ללאה ורחל, לידת השבטים, בריחת יעקב מלבן.", haftara: { sfaradi: "הושע יב:יג - יד:י", ashkenazi: "הושע יב:יג - יד:י" } },
    { name: "וישלח", book: "בראשית", reference: "לב:ד - לו:מג", summary: "יעקב פוגש את עשו, מאבק עם המלאך, שם ישראל, מעשה דינה, מות רחל, תולדות עשו.", haftara: { sfaradi: "עובדיה א:א - א:כא", ashkenazi: "עובדיה א:א - א:כא" } },
    { name: "וישב", book: "בראשית", reference: "לז:א - מ:כג", summary: "חלומות יוסף, מכירתו לעבד, יהודה ותמר, יוסף בבית פוטיפר, יוסף בבית הסוהר, חלומות שר המשקים ושר האופים.", haftara: { sfaradi: "עמוס ב:ו - ג:ח", ashkenazi: "עמוס ב:ו - ג:ח" } },
    { name: "מקץ", book: "בראשית", reference: "מא:א - מד:יז", summary: "חלומות פרעה, יוסף פותר ומתמנה למשנה למלך, ירידת האחים למצרים, הגביע בשק בנימין.", haftara: { sfaradi: "מלכים א ג:טו - ד:א", ashkenazi: "מלכים א ג:טו - ד:א" } },
    { name: "ויגש", book: "בראשית", reference: "מד:יח - מז:כז", summary: "יהודה נגש ליוסף, יוסף מתגלה לאחיו, יעקב יורד למצרים, ההתיישבות בארץ גושן.", haftara: { sfaradi: "יחזקאל לז:טו - לז:כח", ashkenazi: "יחזקאל לז:טו - לז:כח" } },
    { name: "ויחי", book: "בראשית", reference: "מז:כח - נ:כו", summary: "יעקב מברך את אפרים ומנשה, ברכות השבטים, מות יעקב וקבורתו במכפלה, מות יוסף.", haftara: { sfaradi: "מלכים א ב:א - ב:יב", ashkenazi: "מלכים א ב:א - ב:יב" } },
  ],
  "שמות": [
    { name: "שמות", book: "שמות", reference: "א:א - ו:א", summary: "שעבוד מצרים, לידת משה, הסנה הבוער, שליחות משה לפרעה.", haftara: { sfaradi: "ישעיהו כז:ו - כח:יג", ashkenazi: "ישעיהו כז:ו - כח:יג" } },
    { name: "וארא", book: "שמות", reference: "ו:ב - ט:לה", summary: "שבע המכות הראשונות: דם, צפרדע, כינים, ערוב, דבר, שחין, ברד.", haftara: { sfaradi: "יחזקאל כח:כה - כט:כא", ashkenazi: "יחזקאל כח:כה - כט:כא" } },
    { name: "בא", book: "שמות", reference: "י:א - יג:טז", summary: "מכת ארבה, חושך, מכת בכורות, ליל הסדר, יציאת מצרים.", haftara: { sfaradi: "ירמיהו מו:יג - מו:כח", ashkenazi: "ירמיהו מו:יג - מו:כח" } },
    { name: "בשלח", book: "שמות", reference: "יג:יז - יז:טז", summary: "קריעת ים סוף, שירת הים, המן, מי מריבה, מלחמת עמלק.", haftara: { sfaradi: "שופטים ד:ד - ה:לא", ashkenazi: "שופטים ד:ד - ה:לא" } },
    { name: "יתרו", book: "שמות", reference: "יח:א - כ:כג", summary: "יתרו מצטרף למחנה, מינוי שופטים, מעמד הר סיני, עשרת הדברות.", haftara: { sfaradi: "ישעיהו ו:א - ו:יג", ashkenazi: "ישעיהו ו:א - ז:ו" } },
    { name: "משפטים", book: "שמות", reference: "כא:א - כד:יח", summary: "דיני עבד עברי, נזיקין, משפטים אזרחיים, שלוש רגלים, ברית סיני.", haftara: { sfaradi: "ירמיהו לד:ח - לד:כב", ashkenazi: "ירמיהו לד:ח - לד:כב" } },
    { name: "תרומה", book: "שמות", reference: "כה:א - כז:יט", summary: "ציווי על בניית המשכן, הארון, השולחן, המנורה, היריעות והקרשים.", haftara: { sfaradi: "מלכים א ה:כו - ו:יג", ashkenazi: "מלכים א ה:כו - ו:יג" } },
    { name: "תצוה", book: "שמות", reference: "כז:כ - ל:י", summary: "בגדי הכהונה, חושן המשפט, האפוד, מעיל, ציץ, חינוך הכהנים.", haftara: { sfaradi: "יחזקאל מג:י - מג:כז", ashkenazi: "יחזקאל מג:י - מג:כז" } },
    { name: "כי תשא", book: "שמות", reference: "ל:יא - לד:לה", summary: "מחצית השקל, חטא העגל, שבירת הלוחות, י\"ג מידות הרחמים, הלוחות השניים.", haftara: { sfaradi: "מלכים א יח:א - יח:לט", ashkenazi: "מלכים א יח:א - יח:לט" } },
    { name: "ויקהל", book: "שמות", reference: "לה:א - לח:כ", summary: "שבת, התרומות למשכן, בצלאל ואהליאב, בניית כלי המשכן.", haftara: { sfaradi: "מלכים א ז:מ - ז:נ", ashkenazi: "מלכים א ז:מ - ז:נ" } },
    { name: "פקודי", book: "שמות", reference: "לח:כא - מ:לח", summary: "חשבון המשכן, בגדי הכהונה, הקמת המשכן, ענן ה' על המשכן.", haftara: { sfaradi: "מלכים א ז:נא - ח:כא", ashkenazi: "מלכים א ז:נא - ח:כא" } },
  ],
  "ויקרא": [
    { name: "ויקרא", book: "ויקרא", reference: "א:א - ה:כו", summary: "קרבן עולה, מנחה, שלמים, חטאת ואשם.", haftara: { sfaradi: "ישעיהו מג:כא - מד:כג", ashkenazi: "ישעיהו מג:כא - מד:כג" } },
    { name: "צו", book: "ויקרא", reference: "ו:א - ח:לו", summary: "תורת הקרבנות, שבעת ימי המילואים, חינוך אהרן ובניו.", haftara: { sfaradi: "ירמיהו ז:כא - ח:ג", ashkenazi: "ירמיהו ז:כא - ח:ג" } },
    { name: "שמיני", book: "ויקרא", reference: "ט:א - יא:מז", summary: "היום השמיני, מות נדב ואביהוא, מאכלות אסורות - בהמות, דגים, עופות.", haftara: { sfaradi: "שמואל ב ו:א - ו:יט", ashkenazi: "שמואל ב ו:א - ז:יז" } },
    { name: "תזריע", book: "ויקרא", reference: "יב:א - יג:נט", summary: "טומאת יולדת, נגעי צרעת באדם ובבגדים.", haftara: { sfaradi: "מלכים ב ד:מב - ה:יט", ashkenazi: "מלכים ב ד:מב - ה:יט" } },
    { name: "מצורע", book: "ויקרא", reference: "יד:א - טו:לג", summary: "טהרת המצורע, נגעי בתים, טומאת זב וזבה.", haftara: { sfaradi: "מלכים ב ז:ג - ז:כ", ashkenazi: "מלכים ב ז:ג - ז:כ" } },
    { name: "אחרי מות", book: "ויקרא", reference: "טז:א - יח:ל", summary: "עבודת יום הכיפורים, איסור אכילת דם, עריות.", haftara: { sfaradi: "יחזקאל כב:א - כב:טז", ashkenazi: "יחזקאל כב:א - כב:טז" } },
    { name: "קדושים", book: "ויקרא", reference: "יט:א - כ:כז", summary: "\"קדושים תהיו\", ואהבת לרעך כמוך, דיני צדק ומשפט, עונשי עריות.", haftara: { sfaradi: "עמוס ט:ז - ט:טו", ashkenazi: "יחזקאל כ:ב - כ:כ" } },
    { name: "אמור", book: "ויקרא", reference: "כא:א - כד:כג", summary: "קדושת הכהנים, המועדים - שבת, פסח, שבועות, ראש השנה, יום כיפור, סוכות.", haftara: { sfaradi: "יחזקאל מד:טו - מד:לא", ashkenazi: "יחזקאל מד:טו - מד:לא" } },
    { name: "בהר", book: "ויקרא", reference: "כה:א - כו:ב", summary: "שמיטה, יובל, איסור ריבית, גאולת קרקע ועבדים.", haftara: { sfaradi: "ירמיהו לב:ו - לב:כז", ashkenazi: "ירמיהו לב:ו - לב:כז" } },
    { name: "בחוקותי", book: "ויקרא", reference: "כו:ג - כז:לד", summary: "ברכות וקללות, ערכי הקדש, מעשר.", haftara: { sfaradi: "ירמיהו טז:יט - יז:יד", ashkenazi: "ירמיהו טז:יט - יז:יד" } },
  ],
  "במדבר": [
    { name: "במדבר", book: "במדבר", reference: "א:א - ד:כ", summary: "מפקד השבטים, סדר המחנה, תפקידי הלויים.", haftara: { sfaradi: "הושע ב:א - ב:כב", ashkenazi: "הושע ב:א - ב:כב" } },
    { name: "נשא", book: "במדבר", reference: "ד:כא - ז:פט", summary: "תפקידי הלויים, סוטה, נזיר, ברכת כהנים, קרבנות הנשיאים.", haftara: { sfaradi: "שופטים יג:ב - יג:כה", ashkenazi: "שופטים יג:ב - יג:כה" } },
    { name: "בהעלותך", book: "במדבר", reference: "ח:א - יב:טז", summary: "הדלקת המנורה, פסח שני, חצוצרות, מתאוננים, נבואת אלדד ומידד, צרעת מרים.", haftara: { sfaradi: "זכריה ב:יד - ד:ז", ashkenazi: "זכריה ב:יד - ד:ז" } },
    { name: "שלח", book: "במדבר", reference: "יג:א - טו:מא", summary: "שליחת המרגלים, חטא המרגלים, עונש ארבעים שנה, מצוות ציצית.", haftara: { sfaradi: "יהושע ב:א - ב:כד", ashkenazi: "יהושע ב:א - ב:כד" } },
    { name: "קרח", book: "במדבר", reference: "טז:א - יח:לב", summary: "מחלוקת קרח, בליעת האדמה, מטה אהרן פורח, מתנות כהונה ולוויה.", haftara: { sfaradi: "שמואל א יא:יד - יב:כב", ashkenazi: "שמואל א יא:יד - יב:כב" } },
    { name: "חוקת", book: "במדבר", reference: "יט:א - כב:א", summary: "פרה אדומה, מות מרים, מי מריבה, מות אהרן, נחש הנחושת, שירת הבאר.", haftara: { sfaradi: "שופטים יא:א - יא:לג", ashkenazi: "שופטים יא:א - יא:לג" } },
    { name: "בלק", book: "במדבר", reference: "כב:ב - כה:ט", summary: "בלק שולח לבלעם, האתון, ברכות בלעם, חטא בעל פעור.", haftara: { sfaradi: "מיכה ה:ו - ו:ח", ashkenazi: "מיכה ה:ו - ו:ח" } },
    { name: "פינחס", book: "במדבר", reference: "כה:י - ל:א", summary: "ברית שלום לפינחס, מפקד שני, בנות צלפחד, יהושע ממונה, קרבנות המועדים.", haftara: { sfaradi: "מלכים א יח:מו - יט:כא", ashkenazi: "מלכים א יח:מו - יט:כא" } },
    { name: "מטות", book: "במדבר", reference: "ל:ב - לב:מב", summary: "דיני נדרים, מלחמת מדין, חלוקת השלל, בני גד ובני ראובן.", haftara: { sfaradi: "ירמיהו א:א - ב:ג", ashkenazi: "ירמיהו א:א - ב:ג" } },
    { name: "מסעי", book: "במדבר", reference: "לג:א - לו:יג", summary: "מ\"ב מסעות בני ישראל, גבולות הארץ, ערי מקלט, נחלת בנות צלפחד.", haftara: { sfaradi: "ירמיהו ב:ד - ב:כח", ashkenazi: "ירמיהו ב:ד - ב:כח" } },
  ],
  "דברים": [
    { name: "דברים", book: "דברים", reference: "א:א - ג:כב", summary: "נאום משה - סיכום המסע במדבר, מינוי שופטים, חטא המרגלים.", haftara: { sfaradi: "ישעיהו א:א - א:כז", ashkenazi: "ישעיהו א:א - א:כז" } },
    { name: "ואתחנן", book: "דברים", reference: "ג:כג - ז:יא", summary: "משה מתחנן להיכנס לארץ, עשרת הדברות, קריאת שמע, ואהבת.", haftara: { sfaradi: "ישעיהו מ:א - מ:כו", ashkenazi: "ישעיהו מ:א - מ:כו" } },
    { name: "עקב", book: "דברים", reference: "ז:יב - יא:כה", summary: "הבטחת הברכה, זכירת ניסי המדבר, פרשה שנייה של קריאת שמע.", haftara: { sfaradi: "ישעיהו מט:יד - נא:ג", ashkenazi: "ישעיהו מט:יד - נא:ג" } },
    { name: "ראה", book: "דברים", reference: "יא:כו - טז:יז", summary: "ברכה וקללה, איסור עבודה זרה, מאכלות אסורות, מעשר, שמיטת כספים, שלוש רגלים.", haftara: { sfaradi: "ישעיהו נד:יא - נה:ה", ashkenazi: "ישעיהו נד:יא - נה:ה" } },
    { name: "שופטים", book: "דברים", reference: "טז:יח - כא:ט", summary: "מינוי שופטים ומלך, כהנים ולויים, נביא, ערי מקלט, דיני מלחמה.", haftara: { sfaradi: "ישעיהו נא:יב - נב:יב", ashkenazi: "ישעיהו נא:יב - נב:יב" } },
    { name: "כי תצא", book: "דברים", reference: "כא:י - כה:יט", summary: "74 מצוות - דיני משפחה, הגינות, שילוח הקן, מחיית עמלק.", haftara: { sfaradi: "ישעיהו נד:א - נד:י", ashkenazi: "ישעיהו נד:א - נד:י" } },
    { name: "כי תבוא", book: "דברים", reference: "כו:א - כט:ח", summary: "ביכורים, וידוי מעשרות, ברכות וקללות בהר גריזים והר עיבל.", haftara: { sfaradi: "ישעיהו ס:א - ס:כב", ashkenazi: "ישעיהו ס:א - ס:כב" } },
    { name: "ניצבים", book: "דברים", reference: "כט:ט - ל:כ", summary: "ברית ערבות מואב, התשובה, \"החיים והמוות נתתי לפניך - ובחרת בחיים\".", haftara: { sfaradi: "ישעיהו סא:י - סג:ט", ashkenazi: "ישעיהו סא:י - סג:ט" } },
    { name: "וילך", book: "דברים", reference: "לא:א - לא:ל", summary: "משה בן 120, מינוי יהושע, מצוות הקהל, כתיבת התורה.", haftara: { sfaradi: "הושע יד:ב - מיכה ז:כ", ashkenazi: "הושע יד:ב - מיכה ז:כ" } },
    { name: "האזינו", book: "דברים", reference: "לב:א - לב:נב", summary: "שירת האזינו - שירת העדות, ציווי משה לעלות להר נבו.", haftara: { sfaradi: "שמואל ב כב:א - כב:נא", ashkenazi: "שמואל ב כב:א - כב:נא" } },
    { name: "וזאת הברכה", book: "דברים", reference: "לג:א - לד:יב", summary: "ברכת משה לשבטים, מות משה על הר נבו, \"ולא קם נביא עוד בישראל כמשה\".", haftara: { sfaradi: "יהושע א:א - א:יח", ashkenazi: "יהושע א:א - א:יח" } },
  ],
};

const BOOKS = ["בראשית", "שמות", "ויקרא", "במדבר", "דברים"];
const BOOK_ICONS: Record<string, string> = {
  "בראשית": "🌍", "שמות": "🔥", "ויקרא": "🕊️", "במדבר": "🏜️", "דברים": "📜",
};

type Nusach = "sfaradi" | "ashkenazi";

const ParashatHashavua = () => {
  const [selectedBook, setSelectedBook] = useState("בראשית");
  const [selectedParasha, setSelectedParasha] = useState<Parasha | null>(null);
  const [nusach, setNusach] = useState<Nusach>("sfaradi");

  const parshiot = PARSHIOT[selectedBook] || [];

  return (
    <section className="py-16 px-4">
      <div className="container max-w-5xl mx-auto">
        <h2 className="text-4xl font-heading font-bold text-center text-secondary mb-2">
          📜 פרשות השבוע
        </h2>
        <p className="text-center text-muted-foreground mb-8">
          כל פרשות התורה עם תקציר והפטרה לפי נוסח ספרדי ואשכנזי
        </p>

        {/* נוסח */}
        <div className="flex justify-center gap-4 mb-6">
          <button
            onClick={() => setNusach("sfaradi")}
            className={`px-5 py-2 rounded-lg font-bold text-sm transition-all duration-300 ${
              nusach === "sfaradi"
                ? "bg-gradient-gold text-secondary shadow-gold"
                : "bg-muted text-muted-foreground hover:bg-cream-dark"
            }`}
          >
            הפטרה ספרדית
          </button>
          <button
            onClick={() => setNusach("ashkenazi")}
            className={`px-5 py-2 rounded-lg font-bold text-sm transition-all duration-300 ${
              nusach === "ashkenazi"
                ? "bg-gradient-gold text-secondary shadow-gold"
                : "bg-muted text-muted-foreground hover:bg-cream-dark"
            }`}
          >
            הפטרה אשכנזית
          </button>
        </div>

        {/* חומשים */}
        <div className="flex flex-wrap justify-center gap-3 mb-8">
          {BOOKS.map((book) => (
            <button
              key={book}
              onClick={() => { setSelectedBook(book); setSelectedParasha(null); }}
              className={`px-5 py-2.5 rounded-full font-bold transition-all duration-300 text-sm ${
                selectedBook === book
                  ? "bg-secondary text-secondary-foreground shadow-lg"
                  : "bg-card text-muted-foreground border border-border hover:border-primary/40"
              }`}
            >
              {BOOK_ICONS[book]} {book}
            </button>
          ))}
        </div>

        {/* פרשות */}
        <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mb-8">
          {parshiot.map((p, i) => (
            <button
              key={p.name}
              onClick={() => setSelectedParasha(selectedParasha?.name === p.name ? null : p)}
              className={`p-4 rounded-lg text-center font-heading font-bold transition-all duration-300 hover:-translate-y-0.5 ${
                selectedParasha?.name === p.name
                  ? "bg-gradient-gold text-secondary shadow-gold-lg scale-105"
                  : "bg-card text-foreground border border-border hover:border-primary/40 hover:shadow-gold"
              }`}
            >
              <span className="text-xs text-muted-foreground block mb-1">פרשה {i + 1}</span>
              {p.name}
            </button>
          ))}
        </div>

        {/* פרטי פרשה */}
        {selectedParasha && (
          <Card className="bg-card border-primary/30 shadow-gold-lg animate-fade-in-up">
            <CardHeader className="pb-3">
              <CardTitle className="text-2xl font-heading text-secondary text-center">
                📖 פרשת {selectedParasha.name}
              </CardTitle>
              <p className="text-center text-primary font-medium">
                {selectedParasha.book} {selectedParasha.reference}
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-heading font-bold text-secondary mb-2">תקציר הפרשה</h4>
                <p className="text-foreground/80 leading-relaxed">{selectedParasha.summary}</p>
              </div>
              <div className="bg-muted/50 rounded-lg p-4">
                <h4 className="font-heading font-bold text-secondary mb-1">
                  📘 הפטרה ({nusach === "sfaradi" ? "ספרדי" : "אשכנזי"})
                </h4>
                <p className="text-foreground/80">
                  {nusach === "sfaradi" ? selectedParasha.haftara.sfaradi : selectedParasha.haftara.ashkenazi}
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </section>
  );
};

export default ParashatHashavua;
