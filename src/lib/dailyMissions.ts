export interface DailyMission {
  key: string;
  title: string;
  description: string;
  emoji: string;
  gender: "all" | "female" | "male";
}

// Pool of warm, simple daily missions. Selection by day-of-year + gender.
export const MISSIONS_ALL: DailyMission[] = [
  { key: "modeh-ani", title: "להגיד מודה אני בכוונה", description: "ברגע שאת/ה פוקח/ת עיניים — עצרו לרגע, חייכו ותגידו את המילים לאט.", emoji: "🌅", gender: "all" },
  { key: "tehilim-1", title: "פרק תהילים אחד", description: "פרק אחד בלבד היום. אפילו קצר. זה מספיק כדי לפתוח שערים.", emoji: "📖", gender: "all" },
  { key: "smile-stranger", title: "לחייך לאדם שלא מכירים", description: "חיוך אחד אמיתי בדרך — לקופאית, לשכן, לנהג. חסד קטן שמשנה יום.", emoji: "😊", gender: "all" },
  { key: "thank-someone", title: "להגיד תודה למישהו קרוב", description: "שלחו הודעה קצרה למישהו ותכתבו לו מה אתם מעריכים בו. בלי סיבה.", emoji: "💌", gender: "all" },
  { key: "berachot-kavana", title: "ברכה אחת בכוונה מלאה", description: "בחרו ברכה אחת היום (המוציא? שהכל?) ותגידו אותה לאט, מילה במילה.", emoji: "🍞", gender: "all" },
  { key: "tzedaka", title: "צדקה — אפילו שקל", description: "להכניס מטבע לקופה לפני התפילה / לפני יציאה מהבית. סגולה גדולה.", emoji: "🪙", gender: "all" },
  { key: "no-lashon-hara", title: "10 דקות בלי לשון הרע", description: "10 דקות שלמות שלא מדברים על אף אחד. אפילו אם זה אמת. נסו ותרגישו.", emoji: "🤐", gender: "all" },
  { key: "torah-2min", title: "2 דקות של תורה", description: "פתחו ספר, הקשיבו לשיעור קצר באתר, או קראו הלכה אחת. הזרע מתחיל קטן.", emoji: "📚", gender: "all" },
  { key: "call-parent", title: "להתקשר להורה", description: "שיחה קצרה רק כדי לשאול מה שלומם. כיבוד הורים הכי גדול שיש.", emoji: "📞", gender: "all" },
  { key: "deep-breath", title: "3 נשימות עמוקות לפני תגובה", description: "כשמשהו מעצבן היום — לפני שעונים, 3 נשימות. מציל מ-90% מהריבים.", emoji: "🌬️", gender: "all" },

  // Female-leaning
  { key: "challah-blessing", title: "ברכה על הפרשת חלה", description: "אם את אופה היום — הפרישי חלה והתפללי על הילדים, על השלום בבית.", emoji: "🍞", gender: "female" },
  { key: "candles-kavana", title: "להדליק נרות בכוונה", description: "אפילו נר רגיל היום. דקה של תפילה אחרי ההדלקה — זמן של ישועות.", emoji: "🕯️", gender: "female" },
  { key: "tznua-thought", title: "מחשבה אחת על צניעות", description: "לא חוק — רק לעצור ולחשוב: 'אני בת מלך'. זה משנה איך מתלבשים.", emoji: "👑", gender: "female" },

  // Male-leaning
  { key: "tefillin", title: "להניח תפילין בכוונה", description: "היום נסה להניח לאט. להרגיש את הרצועות. להגיד את הברכה במתינות.", emoji: "🖤", gender: "male" },
  { key: "minyan", title: "תפילה במניין", description: "השתדל היום ללכת לבית כנסת. אפילו תפילה אחת. הציבור פותח שערים.", emoji: "🕍", gender: "male" },
  { key: "shema-kavana", title: "פסוק ראשון של שמע בכוונה", description: "רק הפסוק הראשון. עיניים סגורות. לאט. זה הכל.", emoji: "✡️", gender: "male" },
];

export const getMissionOfDay = (
  date: Date,
  gender: "female" | "male" | null,
): DailyMission => {
  const pool = MISSIONS_ALL.filter(
    (m) => m.gender === "all" || m.gender === gender,
  );
  // Day-of-year deterministic selection
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  return pool[dayOfYear % pool.length];
};

export const todayIsoIsrael = (): string =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
