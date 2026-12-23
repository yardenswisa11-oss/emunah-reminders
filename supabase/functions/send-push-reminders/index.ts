// Send Web Push notifications for scheduled reminders.
// Invoked by a cron job every minute. Uses Israel local time + Hebrew calendar.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { HDate, months } from "npm:@hebcal/core";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// ---------- Hebrew + Gregorian date helpers (Israel TZ) ----------

const israelWeekday = (d: Date): number => {
  // 0=Sun ... 6=Sat in Israel time
  const s = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jerusalem",
    weekday: "short",
  }).format(d);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(s);
};

const israelDateOnly = (d: Date): Date => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value || "1";
  const year = Number(get("year"));
  const month = Number(get("month"));
  const day = Number(get("day"));
  return new Date(Date.UTC(year, month - 1, day, 12));
};

const hd = (d: Date) => new HDate(israelDateOnly(d));

const addDays = (d: Date, n: number): Date =>
  new Date(israelDateOnly(d).getTime() + n * 24 * 60 * 60 * 1000);

// ---------- Reminder schedule meta ----------

type DateCheck = (now: Date) => boolean;

interface ScheduleEntry {
  body: string | ((d: Date) => string);
  dateCheck?: DateCheck;
  dailyDefault?: boolean;
  fixedTime?: string; // HH:MM (IL) — overrides per-user remind_at
  scheduleLabel: string;
}

const resolveBody = (entry: ScheduleEntry, d: Date): string =>
  typeof entry.body === "function" ? entry.body(d) : entry.body;

const bodyWithSchedule = (entry: ScheduleEntry, d: Date) =>
  `${resolveBody(entry, d)}\n${entry.dailyDefault ? "תדירות: יומי" : `תאריך התראה: ${entry.scheduleLabel}`}`;

// ---------- Daily tzaddik stories (rotation by day of year, IL TZ) ----------
const TZADDIK_STORIES: { title: string; text: string; lesson: string }[] = [
  { title: "הבעל שם טוב והעגלון", text: "פעם נסע הבעש\"ט עם עגלון פשוט. בדרך נתקע העגלון בבוץ. הבעש\"ט אמר: 'אתה יכול!' העגלון ענה: 'אני יכול — אבל לא רוצה.' אמר הבעש\"ט: 'זה הסוד של כל החיים — לרצות.'", lesson: "הכל מתחיל ברצון הפנימי שלך 💫" },
  { title: "רבי לוי יצחק מברדיטשוב", text: "פעם ראה יהודי משמן את גלגלי העגלה שלו בזמן שהוא מתפלל. במקום לכעוס, הרים עיניו לשמיים ואמר: 'ריבונו של עולם, ראה כמה קדוש עמך — אפילו כשהוא משמן עגלה, הוא מתפלל אליך!'", lesson: "תמיד אפשר למצוא את הטוב באחר 🌿" },
  { title: "החפץ חיים והדמעה", text: "תלמיד בא לחפץ חיים שבור ומדוכא. החפץ חיים לא אמר מילה — רק הניח ידו על כתפו ובכה איתו. התלמיד יצא משם אדם חדש. 'דמעה אחת של אהבה,' אמר אחר כך, 'שווה אלף דרשות.'", lesson: "לב פתוח מרפא יותר מכל מילה 💛" },
  { title: "רבי זושא מאניפולי", text: "רבי זושא אמר: 'כשאגיע לשמיים לא ישאלו אותי למה לא היית כמו משה רבנו. ישאלו אותי — זושא, למה לא היית זושא?'", lesson: "התפקיד שלך הוא להיות את — אין אף אחת כמוך ✨" },
  { title: "המגיד ממזריטש והילד", text: "ילד קטן ברח מהחדר ובכה במחבוא. שאלו אותו למה. ענה: 'שיחקתי מחבואים וכל החברים שלי הלכו ואיש לא חיפש אותי.' המגיד שמע ופרץ בבכי: 'כך אומר הקב\"ה — אני מתחבא ואיש לא מחפש.'", lesson: "ה' מחכה לחיפוש קטן שלך — הוא קרוב יותר ממה שנדמה 🌟" },
  { title: "הסבא מנובהרדוק", text: "תלמיד שאל: 'איך מתגברים על פחד מבני אדם?' ענה לו הסבא: 'תזכור — האדם הוא רק עפר. למה לפחד מעפר? תפחד רק ממי שברא את העפר.'", lesson: "מי שמפחדת מהבורא — לא מפחדת משום אדם 🛡️" },
  { title: "רבי נחמן מברסלב", text: "'אם אתה מאמין שאפשר לקלקל — תאמין שאפשר לתקן.' זה היה ציטוט קבוע של רבי נחמן לתלמידיו השבורים.", lesson: "אין מצב אבוד — כל יום הוא התחלה חדשה 🌅" },
  { title: "החזון איש והאישה הענייה", text: "אישה ענייה באה לחזון איש לבקש ברכה. הוא קם מכיסאו ועמד מולה כל זמן השיחה. כששאלו אותו למה, אמר: 'היא עניה — ה' אוהב את העניים. איך אשב כשמולי עומדת אהובה של ה'?'", lesson: "כבוד לזולת — זה כבוד לקב\"ה 👑" },
  { title: "רבי אריה לוין", text: "כשהלך לבית החולים ביקר חולה ושאל: 'איך אנחנו מרגישים היום?' לא 'איך אתה' — 'איך אנחנו'. הוא לקח את כאבו של השני אל עצמו.", lesson: "ערבות אמיתית — להרגיש את השני כמו את עצמך 💞" },
  { title: "הבן איש חי", text: "אמר הבן איש חי: 'תפילה קצרה בכוונה שווה יותר מאלף תפילות ארוכות בלי לב.'", lesson: "איכות לפני כמות — דברי עם ה' מהלב 💗" },
  { title: "רבי שלמה מקרלין", text: "'הירידה הגדולה ביותר של האדם,' אמר רבי שלמה, 'היא כשהוא חושב שהוא צדיק. והעלייה הגדולה ביותר — כשהוא יודע שיש לו עוד לאן לעלות.'", lesson: "ענווה אמיתית פותחת את שערי השמיים 🪜" },
  { title: "הצדיק הנסתר", text: "סיפר רבי לוי יצחק שראה צדיק נסתר אחד שהיה אומר כל בוקר: 'תודה ה' שנתת לי עוד יום לעשות טוב.' זה היה כל סודו.", lesson: "תודה בבוקר משנה את כל היום 🌞" },
  { title: "האדמו\"ר מגור והשמחה", text: "תלמיד בא דיכאון. אמר לו האדמו\"ר: 'תרקוד.' אמר: 'איך ארקוד כשאני עצוב?' אמר: 'בשביל זה תרקוד — שמחה היא לא תוצאה, היא בחירה.'", lesson: "שמחה היא החלטה, לא תחושה 🎵" },
  { title: "רבי ישראל סלנטר", text: "פעם איחר ר' ישראל לתפילה. שאלו אותו למה. ענה: 'בדרך פגשתי אישה שבכתה — לא יכולתי לעבור בלי לעצור. תפילה בלי חסד היא לא תפילה.'", lesson: "בין אדם לחברו קודם לבין אדם למקום 🤝" },
  { title: "הרבי מקוצק", text: "'איפה ה' שורה?' שאל. 'בכל מקום!' ענו תלמידיו. 'לא,' אמר. 'רק במקום שנותנים לו להיכנס.'", lesson: "פתחי לו פתח כחודו של מחט — והוא יפתח לך פתח כפתחו של אולם 🕊️" },
  { title: "החפץ חיים ושמירת הלשון", text: "אמר החפץ חיים: 'בכל פעם שאת עומדת לדבר על מישהי — שאלי את עצמך: האם הייתי אומרת את זה אם היא הייתה כאן?'", lesson: "שמירת הלשון — מתנה לעצמך, לא רק לזולת 🤫" },
  { title: "הבעל שם טוב על שמחה", text: "'עצבות לא חטא,' אמר הבעש\"ט, 'אבל מה שעצבות גורמת — אפילו החטא הגדול ביותר לא גורם.'", lesson: "תני לעצמך רשות להיות שמחה — זו עבודת ה' 🌈" },
  { title: "רבי אלימלך מליז'נסק", text: "כתב בתפילתו: 'ותן בליבנו שנראה כל אחד מעלת חברנו ולא חסרונם.'", lesson: "מי שמחפשת טוב — מוצאת טוב 🔍" },
  { title: "הסטייפלר ומכתב", text: "אישה כתבה לסטייפלר על קשייה. הוא ענה בשתי מילים: 'הקב\"ה איתך.' זה הספיק לה לשנות את חייה.", lesson: "לפעמים שתי מילים מהשמיים שוות הכל 💌" },
  { title: "רבי שמעון בר יוחאי", text: "כשיצא ממערה אחרי 12 שנה ראה יהודי רץ עם שני הדסים בערב שבת. שאל אותו: 'למה שניים?' ענה: 'אחד כנגד זכור ואחד כנגד שמור.' אמר רשב\"י: 'ראה כמה חביבות מצוות על ישראל!' ונחה דעתו.", lesson: "בכל יהודי יש אור — צריך רק לראות אותו 🕯️" },
  { title: "החזון איש על אמונה", text: "'אמונה,' כתב החזון איש, 'אינה הסכמה שכלית — היא חיבור של הלב. השכל מבין שיש בורא, הלב מרגיש שיש אבא.'", lesson: "יש לך אבא בשמיים — שאוהב אותך ממש עכשיו 💙" },
  { title: "רבי מאיר מפרמישלן", text: "פעם נסע בחורף קר עם שלג כבד. העגלון רעד מקור. הוריד רבי מאיר את מעילו ונתן לו. 'איך תיסע בלי מעיל?' שאל העגלון. ענה: 'מי שדואג לחברו — ה' דואג לו.'", lesson: "כשנותנים — מקבלים יותר ממה שאפשר לדמיין 🎁" },
  { title: "האדמו\"ר הזקן והניגון", text: "אמר אדמו\"ר הזקן: 'הניגון הוא העט של הנשמה. כשהמילים נגמרות — הניגון מתחיל.'", lesson: "תני לנשמה לשיר — גם כשאין מילים 🎶" },
  { title: "רבי לוי יצחק והכביסה", text: "ראה אישה תולה כביסה בערב שבת ברגעים האחרונים. במקום לנזוף, אמר לה: 'תזכי לתלות כביסה לבנה לכבוד שבת עוד שנים רבות!' היא בכתה — מאז שמרה שבת בקפידה.", lesson: "מילה טובה משנה לב יותר ממאה תוכחות 🌷" },
  { title: "הסבא מקלם", text: "'הזמן,' אמר הסבא, 'הוא המתנה היחידה שאי אפשר להחזיר. כל שנייה שעברה — עברה לעד. אז תני לכל שנייה משמעות.'", lesson: "היום הזה — הוא יחיד במינו. אל תבזבזי אותו ⏳" },
  { title: "רבי נחמן והדרך", text: "'אם אתה הולך — אתה מגיע,' אמר רבי נחמן. 'גם אם אתה הולך לאט, גם אם נופל ושוב קם — אתה הולך. ורק מי שעוצר — לא מגיע.'", lesson: "צעד קטן ביום — מוביל למקומות גדולים 👣" },
  { title: "החפץ חיים בערב שבת", text: "ילד קטן ראה את החפץ חיים מסדר את הבית בעצמו לפני שבת. שאל: 'למה לא הרבנית?' ענה: 'כי לכבוד שבת — גם רב מותר שיגרוף.'", lesson: "אין דבר קטן מדי בשביל אהבה אמיתית 🏠" },
  { title: "הרבי מאפטא", text: "אמר הרבי מאפטא: 'כשאני אוהב יהודי — אני אוהב את אביו שבשמיים. אהבת ישראל היא אהבת ה'.'", lesson: "אהבי יהודי אחד — וקיבלת את כל התורה 💞" },
  { title: "רבי אלעזר אזכרי", text: "מחבר 'ידיד נפש' אמר: 'מי שמרגיש את ה' כידיד נפש — אין לו עצב. כי איך אפשר להיות עצובה כשהחבר הכי טוב שלך תמיד איתך?'", lesson: "ה' הוא הידיד שלך — לא רק המלך 🤍" },
  { title: "הצמח צדק והברכה", text: "אישה ביקשה ברכה לבנים. אמר לה: 'תחשבי טוב — תהיה טוב. תראי טוב — תהיה טוב.'", lesson: "מחשבה חיובית פותחת שערים בשמיים 🚪" },
];

const getDailyStoryBody = (d: Date): string => {
  const ymd = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric", month: "2-digit", day: "2-digit",
  }).format(d);
  const [y, m, day] = ymd.split("-").map((x) => parseInt(x, 10));
  const dayOfYear = Math.floor(
    (Date.UTC(y, m - 1, day) - Date.UTC(y, 0, 0)) / (1000 * 60 * 60 * 24),
  );
  const s = TZADDIK_STORIES[dayOfYear % TZADDIK_STORIES.length];
  return `✨ ${s.title}\n\n${s.text}\n\n💫 ${s.lesson}`;
};

// Match a Hebrew date in Israel TZ. For non-leap years Adar==Adar; for leap years
// Purim/Ta'anit Esther live in Adar II — accept both.
const onHebDate = (day: number, month: number) => (d: Date) => {
  const h = hd(d);
  if (h.getDate() !== day) return false;
  if (h.getMonth() === month) return true;
  if (month === months.ADAR_II && h.getMonth() === months.ADAR_I && !h.isLeapYear()) return true;
  return false;
};

// One day before a Hebrew date
const dayBeforeHeb = (day: number, month: number) => (d: Date) =>
  onHebDate(day, month)(addDays(d, 1));

// On a specific weekday (0=Sun..6=Sat) in Israel time
const onWeekday = (wd: number) => (d: Date) => israelWeekday(d) === wd;

// Hebrew day numeric (in Asia/Jerusalem)
const hebrewDay = (d: Date): number => hd(d).getDate();

const isRoshChodesh = (d: Date): boolean => {
  const day = hebrewDay(d);
  return day === 1 || day === 30;
};
const isErevRoshChodesh = (d: Date): boolean => {
  const day = hebrewDay(addDays(d, 1));
  return day === 1 || day === 30;
};

// Birkat Halevana: roughly 3-15 of Hebrew month
const birkatLevanaWindow = (d: Date): boolean => {
  const day = hebrewDay(d);
  return day >= 3 && day <= 15;
};

// Sefirat HaOmer: 16 Nisan through 5 Sivan
const sefiratHaOmerWindow = (d: Date): boolean => {
  const h = hd(d);
  const month = h.getMonth(), day = h.getDate();
  if (month === months.NISAN && day >= 16) return true;
  if (month === months.IYYAR) return true;
  if (month === months.SIVAN && day <= 5) return true;
  return false;
};

// Selichot window (Sephardic from Rosh Chodesh Elul through 9 Tishri)
const selichotWindow = (d: Date): boolean => {
  const h = hd(d);
  if (h.getMonth() === months.ELUL) return true;
  if (h.getMonth() === months.TISHREI && h.getDate() <= 9) return true;
  return false;
};

// Chanukah lighting: nights 1-8 (i.e. evenings of 24 Kislev .. 1/2 Tevet)
const chanukahNight = (d: Date): boolean => {
  const h = hd(d);
  if (h.getMonth() === months.KISLEV && h.getDate() >= 25) return true;
  if (h.getMonth() === months.TEVET && h.getDate() <= 3) return true;
  return false;
};

const elulWindow = (d: Date): boolean => hd(d).getMonth() === months.ELUL;

// Eruv tavshilin: needed on erev YT when YT is immediately followed by Shabbat
const eruvTavshilin = (d: Date): boolean => {
  const h = hd(d), m = h.getMonth(), day = h.getDate();
  const wd = israelWeekday(d);
  const isErev =
    (m === months.ELUL && day === 29) ||
    (m === months.TISHREI && (day === 14 || day === 21)) ||
    (m === months.NISAN && (day === 14 || day === 20)) ||
    (m === months.SIVAN && day === 5);
  if (!isErev) return false;
  if (m === months.ELUL) return wd === 3 || wd === 4; // RH = 2 days
  return wd === 4; // 1-day YT — only when Friday
};

// Body text + per-title date filter. The fire time is per-user (`reminders.remind_at`).
const REMINDER_META: Record<string, ScheduleEntry> = {
  // ---- Daily ----
  "תפילת שחרית": { body: "בוקר טוב 🌅 אל תשכחי להתפלל שחרית — תתחילי את היום בחיבור", dailyDefault: true, scheduleLabel: "יומי" },
  "קריאת שמע בזמן": { body: "🌅 זמן קריאת שמע כבר מתקרב — שלא יחלוף!", dailyDefault: true, scheduleLabel: "יומי" },
  "תפילת מנחה": { body: "🌤️ עצרי רגע באמצע היום — תפילת מנחה ממש עכשיו", dailyDefault: true, scheduleLabel: "יומי" },
  "תפילת ערבית": { body: "🌙 לפני שהיום נגמר — אל תשכחי להתפלל ערבית", dailyDefault: true, scheduleLabel: "יומי" },
  "קריאת שמע על המיטה": { body: "🛏️ רגע לפני שאת נרדמת — קריאת שמע על המיטה", dailyDefault: true, scheduleLabel: "יומי" },
  "תיקון חצות": { body: "🕛 שעת חסד מיוחדת — זמן תיקון חצות", dailyDefault: true, scheduleLabel: "יומי" },
  "ברכת המזון": { body: "🍞 אכלת לחם? אל תשכחי לברך ברכת המזון בכוונה", dailyDefault: true, scheduleLabel: "יומי" },
  "לימוד יומי": { body: "📖 חידוש חדש עלה לדף הלימוד היומי — חמש דקות לעצמך עם משהו חדש ללמוד 🌿", dailyDefault: true, scheduleLabel: "אוטומטי עם עליית חידוש חדש" },
  "חיזוק יומי מסיפורי צדיקים": { body: (d) => getDailyStoryBody(d), dailyDefault: true, fixedTime: "08:30", scheduleLabel: "אוטומטי כל בוקר ב-08:30" },

  // ---- Weekly ----
  "הדלקת נרות שבת": { body: "🕯️ עוד מעט שבת — התכונני להדלקת נרות בנחת", dateCheck: onWeekday(5), scheduleLabel: "כל ערב שבת" },
  "פרשת השבוע": { body: "📜 יום חמישי — זמן לשניים מקרא ואחד תרגום לקראת שבת", dateCheck: onWeekday(4), scheduleLabel: "כל יום חמישי" },
  "הבדלה": { body: "🍷 מוצאי שבת — אל תשכחי להבדיל לפני שתאכלי או תעשי מלאכה", dateCheck: onWeekday(6), scheduleLabel: "כל מוצאי שבת" },
  "הפרשת חלה": { body: "🍞 אופה חלות לשבת? אל תשכחי להפריש חלה בברכה", dateCheck: onWeekday(4), scheduleLabel: "כל יום חמישי" },

  // ---- Monthly ----
  "ברכת הלבנה": { body: "🌕 לילה זוהר — זה הזמן לברך ברכת הלבנה", dateCheck: birkatLevanaWindow, scheduleLabel: "ג׳–ט״ו בכל חודש עברי" },
  "יום כיפור קטן": { body: "📖 מחר ראש חודש — אל תשכחי תפילת יום כיפור קטן", dateCheck: isErevRoshChodesh, scheduleLabel: "ערב ראש חודש" },
  "ראש חודש": { body: "🌑 ראש חודש שמח! אל תשכחי הלל ותפילת מוסף", dateCheck: isRoshChodesh, scheduleLabel: "א׳/ל׳ בחודש עברי" },

  // ---- Yearly: צומות — תזכורת יום לפני ----
  "צום גדליה": { body: "⚡ מחר צום גדליה — זכרי לאכול ולשתות לפני עלות השחר", dateCheck: dayBeforeHeb(3, months.TISHREI), scheduleLabel: "ב׳ בתשרי" },
  "צום עשרה בטבת": { body: "⚡ מחר צום עשרה בטבת — הכיני את עצמך מבעוד מועד", dateCheck: dayBeforeHeb(10, months.TEVET), scheduleLabel: "ט׳ בטבת" },
  "תענית אסתר": { body: "⚡ מחר תענית אסתר — לפני פורים נצום ונתפלל", dateCheck: dayBeforeHeb(13, months.ADAR_II), scheduleLabel: "י״ב באדר / אדר ב׳" },
  "צום י\"ז בתמוז": { body: "⚡ מחר צום י\"ז בתמוז — מתחילים ימי בין המצרים", dateCheck: dayBeforeHeb(17, months.TAMUZ), scheduleLabel: "ט״ז בתמוז" },
  "צום תשעה באב": { body: "🕯️ מחר תשעה באב — אל תשכחי סעודה מפסקת לפני שקיעה", dateCheck: dayBeforeHeb(9, months.AV), scheduleLabel: "ח׳ באב" },

  // ---- Yearly: חגים, מועדים והכנות ----
  "סליחות": { body: "📯 ימי הסליחות — קומי השכם לסליחות, ימים של רחמים", dateCheck: selichotWindow, scheduleLabel: "אלול עד ערב יום כיפור" },
  "שמיעת שופר באלול": { body: "📯 כל בוקר באלול — אל תשכחי לשמוע תקיעת שופר", dateCheck: elulWindow, scheduleLabel: "כל חודש אלול" },
  "התרת נדרים": { body: "📜 ערב ראש השנה — אל תשכחי לעשות התרת נדרים בבית הכנסת", dateCheck: onHebDate(29, months.ELUL), scheduleLabel: "כ״ט באלול" },
  "כפרות": { body: "🐓 מחר ערב יום כיפור — אל תשכחי לעשות כפרות (כסף או תרנגול)", dateCheck: dayBeforeHeb(9, months.TISHREI), scheduleLabel: "ח׳ בתשרי" },
  "ארבעת המינים": { body: "🌿 מחר ערב סוכות — אל תשכחי להכין לולב, אתרוג, הדס וערבה", dateCheck: dayBeforeHeb(14, months.TISHREI), scheduleLabel: "י״ג בתשרי" },
  "הושענא רבה": { body: "🌿 הלילה הושענא רבה — תיקון ליל ואמירת תהילים", dateCheck: dayBeforeHeb(21, months.TISHREI), scheduleLabel: "כ׳ בתשרי" },
  "עירוב תבשילין": { body: "🍲 השנה החג סמוך לשבת — אל תשכחי לעשות עירוב תבשילין כדי שתוכלי להכין לשבת מהחג", dateCheck: eruvTavshilin, scheduleLabel: "ערב יום טוב הסמוך לשבת" },
  "חנוכה - הדלקת נרות": { body: "🕎 הגיע זמן הדלקת נרות חנוכה — אל תפספסי!", dateCheck: chanukahNight, scheduleLabel: "ימי חנוכה בלבד" },
  "ט\"ו בשבט": { body: "🌳 מחר ט\"ו בשבט — ראש השנה לאילנות, נהוג לאכול מפירות הארץ", dateCheck: dayBeforeHeb(15, months.SHVAT), scheduleLabel: "י״ד בשבט" },
  "משלוח מנות ומתנות לאביונים": { body: "🎭 מחר פורים שמח! אל תשכחי משלוח מנות ומתנות לאביונים", dateCheck: dayBeforeHeb(14, months.ADAR_II), scheduleLabel: "י״ג באדר / אדר ב׳" },
  "מכירת חמץ": { body: "🍞 ניסן הגיע — אל תשכחי למכור את החמץ דרך הרב לפני פסח", dateCheck: onHebDate(1, months.NISAN), scheduleLabel: "א׳ בניסן" },
  "בדיקת חמץ": { body: "🔍 הערב בדיקת חמץ — אל תשכחי לקיים את המצווה לאור הנר", dateCheck: dayBeforeHeb(14, months.NISAN), scheduleLabel: "י״ג בניסן" },
  "תענית בכורות": { body: "⚡ הבוקר תענית בכורות — אם יש בכור במשפחה, זכרי על סיום מסכת", dateCheck: onHebDate(14, months.NISAN), scheduleLabel: "י״ד בניסן בבוקר" },
  "ביעור חמץ": { body: "🔥 הבוקר ביעור חמץ — אל תשכחי לשרוף את שאריות החמץ עד סוף הזמן", dateCheck: onHebDate(14, months.NISAN), scheduleLabel: "י״ד בניסן בבוקר" },
  "ספירת העומר": { body: "✨ אל תשכחי לספור את העומר הלילה — בברכה ובכוונה", dateCheck: sefiratHaOmerWindow, scheduleLabel: "ט״ז ניסן–ה׳ סיוון" },
  "ל\"ג בעומר": { body: "🔥 מחר ל\"ג בעומר — יום שמחה ושל הילולת רשב\"י", dateCheck: dayBeforeHeb(18, months.IYYAR), scheduleLabel: "י״ז באייר" },
  "תיקון ליל שבועות": { body: "📚 מחר שבועות — תיקון ליל שבועות, נישאר ערים ללמוד", dateCheck: dayBeforeHeb(6, months.SIVAN), scheduleLabel: "ה׳ בסיוון" },
  "ט\"ו באב": { body: "💞 מחר ט\"ו באב — יום שמחה ואהבה בעם ישראל", dateCheck: dayBeforeHeb(15, months.AV), scheduleLabel: "י״ד באב" },
  "משיב הרוח / טל": { body: "🌧️ מחר שמיני עצרת — מתחילים לומר 'משיב הרוח ומוריד הגשם'", dateCheck: dayBeforeHeb(22, months.TISHREI), scheduleLabel: "כ״א בתשרי" },
  "ותן טל ומטר": { body: "💧 מחר ז' במרחשוון — מתחילים לומר 'ותן טל ומטר לברכה'", dateCheck: dayBeforeHeb(7, months.CHESHVAN), scheduleLabel: "ו׳ במרחשוון" },
};

// Get current time-of-day in Israel
const getIsraelNow = (): { hour: number; minute: number; ymd: string } => {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = fmt.formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "0";
  return {
    hour: parseInt(get("hour"), 10),
    minute: parseInt(get("minute"), 10),
    ymd: `${get("year")}-${get("month")}-${get("day")}`,
  };
};

Deno.serve(async (req) => {
  // FROZEN: reminders app paused — shop only. Remove this line to re-enable.
  if (true) return new Response(JSON.stringify({ ok: true, frozen: true }), { headers: { "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const VAPID_PUBLIC_KEY =
      "BGTNKMmLweNFH4dUH6lRx6LwzuiORNtPPTLwjknp6rvX9j54o-6bdXtFR1L2W5kWYnwhnenb7rCaT0C8V9csn1E";
    const VAPID_PRIVATE_KEY = Deno.env.get("VAPID_PRIVATE_KEY") || "";
    const rawSubject = Deno.env.get("VAPID_SUBJECT") || "";
    const VAPID_SUBJECT = /^(mailto:|https?:\/\/)/.test(rawSubject)
      ? rawSubject
      : "mailto:Tslil157@gmail.com";

    if (!VAPID_PRIVATE_KEY) {
      return new Response(JSON.stringify({ error: "VAPID_PRIVATE_KEY missing" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const now = new Date();
    const { hour, minute, ymd } = getIsraelNow();
    const currentMin = hour * 60 + minute;
    const weekday = israelWeekday(now); // 0=Sun..6=Sat

    // Shomer Shabbat: skip all pushes from Friday 18:00 IL until Saturday 20:30 IL
    const isShabbatWindow =
      (weekday === 5 && currentMin >= 18 * 60) ||
      (weekday === 6 && currentMin < 20 * 60 + 30);
    if (isShabbatWindow) {
      return new Response(
        JSON.stringify({ ok: true, skipped: "shabbat", sent: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Helper: extract HH:MM in Israel timezone from a timestamp
    const ilHourMin = (iso: string): { h: number; m: number } => {
      const d = new Date(iso);
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Jerusalem",
        hour: "2-digit", minute: "2-digit", hour12: false,
      }).formatToParts(d);
      return {
        h: parseInt(parts.find((p) => p.type === "hour")!.value, 10),
        m: parseInt(parts.find((p) => p.type === "minute")!.value, 10),
      };
    };

    // Fetch all built-in reminders and filter by their per-user remind_at vs Israel current time.
    // Personal reminders are processed later, so do not return early when built-in reminders are empty.
    const { data: allReminders } = await supabase
      .from("reminders")
      .select("id, user_id, title, remind_at");

    const dueReminders = (allReminders || []).filter((r) => {
      const meta = REMINDER_META[r.title];
      if (!meta) return false;
      // Apply per-title date filter if defined
      if (meta.dateCheck && !meta.dateCheck(now)) return false;
      if (!meta.dateCheck && !meta.dailyDefault) return false;
      // Fixed-time reminders ignore the per-user remind_at and fire at the same time for everyone
      if (meta.fixedTime) {
        const [fh, fm] = meta.fixedTime.split(":").map((x) => parseInt(x, 10));
        const target = fh * 60 + fm;
        const diff = currentMin - target;
        return diff >= 0 && diff <= 5;
      }
      const { h, m } = ilHourMin(r.remind_at);
      const target = h * 60 + m;
      const diff = currentMin - target;
      return diff >= 0 && diff <= 5;
    });

    // For each due reminder, get all subscriptions, send & log
    let sent = 0;
    let skipped = 0;
    let failed = 0;
    let personalDue = 0;
    const invalidEndpoints: string[] = [];

    const userIds = Array.from(new Set(dueReminders.map((r) => r.user_id)));
    const { data: subs } = userIds.length
      ? await supabase
          .from("push_subscriptions")
          .select("user_id, endpoint, p256dh, auth")
          .in("user_id", userIds)
      : { data: [] as any[] };

    let reminderIndex = 0;
    for (const r of dueReminders) {
      // Stagger sends so multiple notifications fired at the same minute don't
      // get collapsed/swallowed by Android/FCM when they arrive in the same tick.
      if (reminderIndex > 0) await new Promise((res) => setTimeout(res, 1500));
      reminderIndex++;
      const body = bodyWithSchedule(REMINDER_META[r.title], now);
      const { error: logErr } = await supabase
        .from("push_send_log")
        .insert({ user_id: r.user_id, reminder_id: r.id, sent_for_date: ymd });
      if (logErr) {
        skipped++;
        continue;
      }

      const urlForTitle =
        r.title === "לימוד יומי"
          ? "/app#daily-learning"
          : r.title === "חיזוק יומי מסיפורי צדיקים"
          ? "/app#daily-strengthening"
          : "/app";

      await supabase.from("in_app_notifications").insert({
        user_id: r.user_id,
        title: r.title,
        body,
        url: urlForTitle,
      });

      const userSubs = (subs || []).filter((s) => s.user_id === r.user_id);
      const payload = JSON.stringify({
        title: r.title,
        body,
        tag: `${r.title}-${ymd}`,
        url: urlForTitle,
      });

      for (const s of userSubs) {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            payload
          );
          sent++;
        } catch (e: any) {
          failed++;
          const code = e?.statusCode;
          if (code === 404 || code === 410) {
            invalidEndpoints.push(s.endpoint);
          }
          console.error("push failed", code, e?.body || e?.message);
        }
      }
    }

    // ---------- Personal reminders ----------
    try {
      const { data: personal } = await supabase
        .from("personal_reminders")
        .select("*")
        .eq("is_active", true);

      if (personal && personal.length > 0) {
        const todayWeekday = weekday; // 0..6
        const todayDayOfMonth = Number(ymd.split("-")[2]);

        const todayH = hd(now);
        const todayHebMonth = todayH.getMonth();
        const todayHebDay = todayH.getDate();
        const todayIsLeap = todayH.isLeapYear();

        const duePersonal = personal.filter((p: any) => {
          if (p.last_sent_date === ymd) return false;
          const [hStr, mStr] = String(p.remind_time).split(":");
          const target = parseInt(hStr, 10) * 60 + parseInt(mStr, 10);
          const diff = currentMin - target;
          if (!(diff >= 0 && diff <= 5)) return false;
          if (p.recurrence === "once") return p.remind_date === ymd;
          if (p.recurrence === "daily") return true;
          if (p.recurrence === "weekly") return Number(p.weekday) === todayWeekday;
          if (p.recurrence === "monthly") return Number(p.day_of_month) === todayDayOfMonth;
          if (p.recurrence === "hebrew_yearly") {
            const hm = Number(p.hebrew_month);
            const hd_ = Number(p.hebrew_day);
            if (!hm || !hd_) return false;
            if (hd_ !== todayHebDay) return false;
            if (hm === todayHebMonth) return true;
            // In non-leap years, Adar II reminders fire on Adar (Adar I slot)
            if (!todayIsLeap && hm === months.ADAR_II && todayHebMonth === months.ADAR_I) return true;
            return false;
          }
          return false;
        });
        personalDue = duePersonal.length;

        const personalUserIds = Array.from(new Set(duePersonal.map((p: any) => p.user_id)));
        const { data: personalSubs } = personalUserIds.length
          ? await supabase
              .from("push_subscriptions")
              .select("user_id, endpoint, p256dh, auth")
              .in("user_id", personalUserIds)
          : { data: [] as any[] };

        for (const p of duePersonal) {
          if (reminderIndex > 0) await new Promise((res) => setTimeout(res, 1500));
          reminderIndex++;

          const body = p.description || "תזכורת אישית מבאמונה שלמה";
          const url = "/app#personal-reminders";

          await supabase.from("in_app_notifications").insert({
            user_id: p.user_id,
            title: p.title,
            body,
            url,
          });

          await supabase
            .from("personal_reminders")
            .update({ last_sent_date: ymd })
            .eq("id", p.id);

          // deactivate one-time reminders after firing
          if (p.recurrence === "once") {
            await supabase.from("personal_reminders").update({ is_active: false }).eq("id", p.id);
          }

          const payload = JSON.stringify({
            title: p.title,
            body,
            tag: `personal-${p.id}-${ymd}`,
            url,
          });
          const userSubs = (personalSubs || []).filter((s: any) => s.user_id === p.user_id);
          for (const s of userSubs) {
            try {
              await webpush.sendNotification(
                { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
                payload,
              );
              sent++;
            } catch (e: any) {
              failed++;
              const code = e?.statusCode;
              if (code === 404 || code === 410) invalidEndpoints.push(s.endpoint);
              console.error("personal push failed", code, e?.body || e?.message);
            }
          }
        }
      }
    } catch (e) {
      console.error("personal reminders error", e);
    }

    // Clean up dead subscriptions
    if (invalidEndpoints.length > 0) {
      await supabase
        .from("push_subscriptions")
        .delete()
        .in("endpoint", invalidEndpoints);
    }


    return new Response(
      JSON.stringify({ ok: true, due: dueReminders.length, personalDue, sent, skipped, failed }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e: any) {
    console.error("send-push-reminders error", e);
    return new Response(JSON.stringify({ error: e?.message || "error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
