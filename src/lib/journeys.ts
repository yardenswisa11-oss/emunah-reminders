export interface JourneyDay {
  day: number;
  title: string;
  body: string;
  action: string;
}

export interface Journey {
  key: string;
  title: string;
  emoji: string;
  description: string;
  color: string;
  days: JourneyDay[];
}

export const JOURNEYS: Journey[] = [
  {
    key: "shalom_bayit",
    title: "שבוע של שלום בית",
    emoji: "❤️",
    description: "7 ימים שמשנים את האווירה בבית",
    color: "from-rose-500/20 to-pink-500/10 border-rose-400/40",
    days: [
      { day: 1, title: "מילה טובה", body: "היום אגיד מילה טובה אחת לבן/בת הזוג שלי — בלי תנאי, בלי 'אבל'.", action: "אמרתי מילה טובה" },
      { day: 2, title: "הקשבה אמיתית", body: "היום אקשיב במשך 5 דקות בלי להפריע, בלי לתת עצות, בלי לפתור.", action: "הקשבתי" },
      { day: 3, title: "מחמאה כנה", body: "היום אמצא דבר אחד אמיתי להעריך — ואגיד אותו בקול.", action: "החמאתי" },
      { day: 4, title: "ויתור קטן", body: "היום אוותר על דבר קטן אחד שחשוב לי, מתוך אהבה.", action: "ויתרתי" },
      { day: 5, title: "מגע חם", body: "היום אתן חיבוק / נשיקה / יד על הכתף — בלי סיבה.", action: "נתתי חום" },
      { day: 6, title: "תפילה משותפת", body: "היום אתפלל בשקט גם על בן/בת הזוג שלי, בשמו/ה.", action: "התפללתי" },
      { day: 7, title: "סליחה", body: "היום אבקש סליחה על דבר אחד — או אסלח בלב על דבר אחד.", action: "סלחתי" },
    ],
  },
  {
    key: "tefila",
    title: "שבוע של תפילה",
    emoji: "🙏",
    description: "מתחילים להתפלל בקביעות, צעד-צעד",
    color: "from-amber-500/20 to-yellow-500/10 border-amber-400/40",
    days: [
      { day: 1, title: "מודה אני", body: "הבוקר אגיד 'מודה אני' לאט, עם כוונה. רק זה.", action: "אמרתי מודה אני" },
      { day: 2, title: "ברוך שאמר", body: "היום אקרא פסוק אחד מתהילים בכוונה.", action: "קראתי פסוק" },
      { day: 3, title: "שמע ישראל", body: "היום אגיד שמע ישראל אחרי שעולה השמש.", action: "אמרתי שמע" },
      { day: 4, title: "שמונה עשרה — ברכה אחת", body: "היום אגיד את ברכת 'שומע תפילה' עם בקשה אישית.", action: "התפללתי" },
      { day: 5, title: "תפילה אישית", body: "היום אדבר עם הקב\"ה במילים שלי — 5 דקות.", action: "דיברתי" },
      { day: 6, title: "תהילים", body: "היום אקרא פרק תהילים אחד שלם.", action: "קראתי תהילים" },
      { day: 7, title: "מעריב על המיטה", body: "לפני שאלך לישון, אגיד שמע ישראל ואודה על היום.", action: "הודיתי" },
    ],
  },
  {
    key: "emunah",
    title: "שבוע של אמונה",
    emoji: "✨",
    description: "מחזקים את האמונה בקטן ובגדול",
    color: "from-indigo-500/20 to-purple-500/10 border-indigo-400/40",
    days: [
      { day: 1, title: "הכל לטובה", body: "היום, כשיקרה משהו לא נעים, אגיד 'גם זו לטובה'.", action: "אמרתי" },
      { day: 2, title: "פסוק אמונה", body: "אקרא ואשנן: 'ה' רועי לא אחסר'.", action: "שיננתי" },
      { day: 3, title: "השגחה פרטית", body: "הערב אכתוב 3 דברים שראיתי בהם את ההשגחה היום.", action: "כתבתי" },
      { day: 4, title: "ביטחון", body: "היום אבחר דבר אחד שאני מודאגת ממנו — ואשליך על ה'.", action: "השלכתי" },
      { day: 5, title: "תודה גם בקשה", body: "היום אגיד תודה על דבר שעוד לא קיבלתי, באמונה שיגיע.", action: "הודיתי מראש" },
      { day: 6, title: "סיפור צדיק", body: "אקרא/אשמע סיפור אחד שמחזק אמונה.", action: "התחזקתי" },
      { day: 7, title: "אמונה בעצמי", body: "אזכיר לעצמי: ה' בחר בי, במשימה הזו, היום.", action: "פנימה" },
    ],
  },
];

export const getJourney = (key: string) =>
  JOURNEYS.find((j) => j.key === key) || null;
