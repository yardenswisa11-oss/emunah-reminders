import { useEffect, useState } from "react";
import { Link } from "@/lib/router-compat";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { LogIn, Lock, Loader2, Sparkles, Bell, BellOff, Plus, Minus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useBrowserReminders } from "@/hooks/useBrowserReminders";
import { subscribeUserToPush, isPushSupported } from "@/lib/push";
import DigitalTimePicker from "@/components/DigitalTimePicker";
import PersonalRemindersSection from "@/components/PersonalRemindersSection";
import HilulotSection from "@/components/HilulotSection";


interface Reminder {
  title: string;
  description: string;
  icon: string;
  category: "daily" | "weekly" | "monthly" | "yearly";
  defaultTime?: string;
  scheduleLabel: string;
  fixedTime?: boolean; // אם true — אין בחירת שעה (שולחים אוטומטית)
}

// Default times per reminder (Israel local time, HH:MM)
// ברירות מחדל "הגיוניות" — שעות שמרבית האנשים יוכלו להשאיר כמו שהן
const DEFAULT_TIMES: Record<string, string> = {
  "תפילת שחרית": "07:00",       // בוקר — זמן תפילת שחרית
  "קריאת שמע בזמן": "08:00",   // לפני סוף זמן ק"ש (בערך 09:00 בממוצע)
  "תפילת מנחה": "16:30",        // אחה"צ — מספיק זמן עד השקיעה
  "תפילת ערבית": "20:00",       // אחרי צאת הכוכבים ברוב השנה
  "קריאת שמע על המיטה": "22:30", // לפני השינה
  "תיקון חצות": "00:00",        // חצות הלילה
  "ברכת המזון": "14:00",        // אחרי ארוחת צהריים
  "לימוד יומי": "09:00",        // בוקר — אוטומטי עם עליית החידוש היומי
  "חיזוק יומי מסיפורי צדיקים": "08:30", // בוקר — סיפור קצר עם מסר
  "הדלקת נרות שבת": "17:30",    // תזכורת לפני הדלקה (משתנה לפי עונה)
  "פרשת השבוע": "14:00",        // יום שישי אחה"צ — זמן לשניים מקרא
  "הבדלה": "20:30",             // אחרי צאת השבת ברוב השנה
  "ברכת הלבנה": "21:00",        // לילה, אחרי תפילת ערבית
  "יום כיפור קטן": "14:00",     // ערב ר"ח, לפני תפילת מנחה
  "ראש חודש": "07:00",          // בוקר — לפני תפילת שחרית
  "צום גדליה": "06:00",         // בוקר הצום
  "צום עשרה בטבת": "06:00",
  "תענית אסתר": "06:00",
  "צום י\"ז בתמוז": "06:00",
  "צום תשעה באב": "18:00",      // תזכורת בערב לפני כניסת הצום
  "סליחות": "05:00",            // לפני שחרית, כנהוג
  "כפרות": "06:00",             // ערב יום כיפור, מוקדם בבוקר
  "ארבעת המינים": "10:00",      // בוקר ערב סוכות
  "הושענא רבה": "22:00",        // ליל הושענא רבה
  "חנוכה - הדלקת נרות": "17:00",// סמוך לשקיעה בחורף
  "משלוח מנות ומתנות לאביונים": "10:00", // בוקר פורים אחרי מגילה
  "בדיקת חמץ": "20:30",         // ליל י"ד בניסן, אחרי צאת הכוכבים
  "ספירת העומר": "21:00",       // אחרי תפילת ערבית
  "תיקון ליל שבועות": "22:30",  // ליל שבועות
  "משיב הרוח / טל": "07:00",    // בוקר, לפני שחרית
  "ותן טל ומטר": "07:00",       // בוקר, לפני שחרית
  "הפרשת חלה": "12:00",         // יום חמישי בצהריים, לפני אפיית חלות
  "שמיעת שופר באלול": "07:00",  // בוקר, כל יום באלול
  "התרת נדרים": "09:00",        // ערב ראש השנה, אחרי שחרית
  "עירוב תבשילין": "12:00",     // ערב יום טוב הסמוך לשבת
  "מכירת חמץ": "10:00",         // א' בניסן בבוקר
  "תענית בכורות": "07:00",      // י"ד בניסן בבוקר
  "ביעור חמץ": "09:00",         // י"ד בניסן בבוקר
  "ל\"ג בעומר": "18:00",        // ערב ל"ג בעומר
  "ט\"ו בשבט": "18:00",         // ערב ט"ו בשבט
  "ט\"ו באב": "18:00",          // ערב ט"ו באב
};

// Build an ISO timestamp for today at HH:MM in Israel timezone
const timeToIsoIsrael = (hhmm: string): string => {
  const [h, m] = hhmm.split(":").map((x) => parseInt(x, 10));
  // Get Israel offset for now
  const now = new Date();
  const ilNow = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const y = ilNow.find((p) => p.type === "year")!.value;
  const mo = ilNow.find((p) => p.type === "month")!.value;
  const d = ilNow.find((p) => p.type === "day")!.value;
  // Construct date as local + adjust to IL — simpler: build as UTC then offset.
  // We'll just store a date whose HH:MM in Israel TZ matches the chosen time.
  // Use a naive approach: create Date from "YYYY-MM-DDTHH:MM:00+02:00/+03:00" depending on DST.
  // Compute offset:
  const test = new Date(`${y}-${mo}-${d}T12:00:00Z`);
  const ilHour = parseInt(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", hour: "2-digit", hour12: false }).format(test),
    10,
  );
  const offset = ilHour - 12; // +2 or +3
  const sign = offset >= 0 ? "+" : "-";
  const off = `${sign}${String(Math.abs(offset)).padStart(2, "0")}:00`;
  return new Date(`${y}-${mo}-${d}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00${off}`).toISOString();
};

// Extract HH:MM (Israel time) from an ISO timestamp
const isoToTimeIsrael = (iso: string): string => {
  const d = new Date(iso);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jerusalem",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(d);
  const h = parts.find((p) => p.type === "hour")!.value;
  const m = parts.find((p) => p.type === "minute")!.value;
  return `${h}:${m}`;
};

const REMINDERS: Reminder[] = [
  // יומי
  { title: "תפילת שחרית", description: "תזכורת לתפילת שחרית בבוקר", icon: "🌅", category: "daily", scheduleLabel: "יומי" },
  { title: "קריאת שמע בזמן", description: "תזכורת לקריאת שמע של שחרית לפני סוף זמנה (מגן אברהם / גר\"א)", icon: "🌅", category: "daily", scheduleLabel: "יומי" },
  { title: "תפילת מנחה", description: "תזכורת לתפילת מנחה לפני השקיעה", icon: "🌤️", category: "daily", scheduleLabel: "יומי" },
  { title: "תפילת ערבית", description: "תזכורת לתפילת ערבית אחרי צאת הכוכבים", icon: "🌙", category: "daily", scheduleLabel: "יומי" },
  { title: "קריאת שמע על המיטה", description: "תזכורת לקריאת שמע על המיטה לפני השינה", icon: "🛏️", category: "daily", scheduleLabel: "יומי" },
  { title: "תיקון חצות", description: "תזכורת לאמירת תיקון חצות בחצות הלילה", icon: "🕛", category: "daily", scheduleLabel: "יומי" },
  { title: "ברכת המזון", description: "תזכורת לברך ברכת המזון בכוונה אחרי סעודה עם לחם", icon: "🍞", category: "daily", scheduleLabel: "יומי" },
  { title: "לימוד יומי", description: "תזכורת אוטומטית ברגע שעולה חידוש חדש לדף הלימוד היומי — חמש דקות של נחת ולימוד לעצמך", icon: "📖", category: "daily", scheduleLabel: "אוטומטי עם עליית חידוש חדש", fixedTime: true },
  { title: "חיזוק יומי מסיפורי צדיקים", description: "סיפור קצר מסיפורי הצדיקים עם מסר חיזוק — נשלח אוטומטית לכולן באותה שעה, ברגע שעולה הסיפור היומי 🌅", icon: "✨", category: "daily", scheduleLabel: "אוטומטי כל בוקר ב-08:30", fixedTime: true },

  // שבועי
  { title: "הדלקת נרות שבת", description: "תזכורת להדלקת נרות 18-40 דקות לפני השקיעה בערב שבת", icon: "🕯️", category: "weekly", scheduleLabel: "כל ערב שבת" },
  { title: "פרשת השבוע", description: "תזכורת לקריאת שניים מקרא ואחד תרגום לפני שבת", icon: "📜", category: "weekly", scheduleLabel: "כל יום חמישי" },
  { title: "הבדלה", description: "תזכורת להבדלה במוצאי שבת אחרי צאת הכוכבים", icon: "🍷", category: "weekly", scheduleLabel: "כל מוצאי שבת" },
  { title: "הפרשת חלה", description: "תזכורת להפריש חלה בברכה כשאופים חלות לכבוד שבת", icon: "🍞", category: "weekly", scheduleLabel: "כל יום חמישי" },

  // חודשי
  { title: "ברכת הלבנה", description: "תזכורת לברכת הלבנה בין ג' לט\"ו בכל חודש עברי, במוצאי שבת", icon: "🌕", category: "monthly", scheduleLabel: "ג׳–ט״ו בכל חודש עברי" },
  { title: "יום כיפור קטן", description: "תזכורת לתפילת יום כיפור קטן בערב ראש חודש", icon: "📖", category: "monthly", scheduleLabel: "ערב ראש חודש" },
  { title: "ראש חודש", description: "תזכורת לתפילת מוסף והלל בראש חודש", icon: "🌑", category: "monthly", scheduleLabel: "א׳/ל׳ בחודש עברי" },

  // שנתי - צומות
  { title: "צום גדליה", description: "ג' בתשרי - תזכורת יום לפני הצום", icon: "⚡", category: "yearly", scheduleLabel: "ב׳ בתשרי" },
  { title: "צום עשרה בטבת", description: "י' בטבת - תזכורת לצום על חורבן ירושלים", icon: "⚡", category: "yearly", scheduleLabel: "ט׳ בטבת" },
  { title: "תענית אסתר", description: "י\"ג באדר - תזכורת לצום לפני פורים", icon: "⚡", category: "yearly", scheduleLabel: "י״ב באדר / אדר ב׳" },
  { title: "צום י\"ז בתמוז", description: "תזכורת לתחילת ימי בין המצרים", icon: "⚡", category: "yearly", scheduleLabel: "ט״ז בתמוז" },
  { title: "צום תשעה באב", description: "תזכורת להכנות לצום ולסעודה מפסקת", icon: "⚡", category: "yearly", scheduleLabel: "ח׳ באב" },
  { title: "תענית בכורות", description: "צום בכורות בערב פסח (או סיום מסכת)", icon: "⚡", category: "yearly", scheduleLabel: "י״ד בניסן בבוקר" },

  // שנתי - חגים, מועדים והכנות
  { title: "סליחות", description: "תזכורת לתקופת הסליחות לפני ראש השנה (ספרדים מר\"ח אלול, אשכנזים ממוצ\"ש לפני ר\"ה)", icon: "📯", category: "yearly", scheduleLabel: "אלול עד ערב יום כיפור" },
  { title: "שמיעת שופר באלול", description: "תזכורת יומית לשמוע תקיעת שופר בבוקר בכל חודש אלול", icon: "📯", category: "yearly", scheduleLabel: "כל חודש אלול" },
  { title: "התרת נדרים", description: "תזכורת להתרת נדרים בערב ראש השנה (כ\"ט באלול)", icon: "📜", category: "yearly", scheduleLabel: "כ״ט באלול" },
  { title: "כפרות", description: "תזכורת לכפרות בערב יום כיפור", icon: "🐓", category: "yearly", scheduleLabel: "ח׳ בתשרי" },
  { title: "ארבעת המינים", description: "תזכורת להכין לולב, אתרוג, הדס וערבה לפני סוכות", icon: "🌿", category: "yearly", scheduleLabel: "י״ג בתשרי" },
  { title: "הושענא רבה", description: "תזכורת לתיקון ליל הושענא רבה ואמירת תהילים", icon: "🌿", category: "yearly", scheduleLabel: "כ׳ בתשרי" },
  { title: "עירוב תבשילין", description: "תזכורת לעשות עירוב תבשילין כשחג סמוך לשבת (חל רק בשנים מסוימות)", icon: "🍲", category: "yearly", scheduleLabel: "ערב יום טוב הסמוך לשבת" },
  { title: "חנוכה - הדלקת נרות", description: "תזכורת להדלקת נרות חנוכה בזמן - בשקיעה או בצאת הכוכבים", icon: "🕎", category: "yearly", scheduleLabel: "ימי חנוכה בלבד" },
  { title: "ט\"ו בשבט", description: "ראש השנה לאילנות - תזכורת לאכול מפירות הארץ", icon: "🌳", category: "yearly", scheduleLabel: "י״ד בשבט" },
  { title: "משלוח מנות ומתנות לאביונים", description: "תזכורת למצוות פורים", icon: "🎭", category: "yearly", scheduleLabel: "י״ג באדר / אדר ב׳" },
  { title: "מכירת חמץ", description: "תזכורת למכור את החמץ דרך הרב לפני פסח", icon: "🍞", category: "yearly", scheduleLabel: "א׳ בניסן" },
  { title: "בדיקת חמץ", description: "תזכורת לבדיקת חמץ בליל י\"ד בניסן", icon: "🔍", category: "yearly", scheduleLabel: "י״ג בניסן" },
  { title: "ביעור חמץ", description: "תזכורת לשרוף את שאריות החמץ בבוקר י\"ד בניסן", icon: "🔥", category: "yearly", scheduleLabel: "י״ד בניסן בבוקר" },
  { title: "ספירת העומר", description: "תזכורת יומית לספירת העומר בין פסח לשבועות", icon: "✨", category: "yearly", scheduleLabel: "ט״ז ניסן–ה׳ סיוון" },
  { title: "ל\"ג בעומר", description: "תזכורת ליום שמחה והילולת רשב\"י", icon: "🔥", category: "yearly", scheduleLabel: "י״ז באייר" },
  { title: "תיקון ליל שבועות", description: "תזכורת ללימוד כל הלילה בליל שבועות", icon: "📚", category: "yearly", scheduleLabel: "ה׳ בסיוון" },
  { title: "ט\"ו באב", description: "תזכורת ליום אהבה ושמחה בעם ישראל", icon: "💞", category: "yearly", scheduleLabel: "י״ד באב" },
  { title: "משיב הרוח / טל", description: "תזכורת להתחלת אמירת 'משיב הרוח ומוריד הגשם' בשמיני עצרת ו'מוריד הטל' בפסח", icon: "🌧️", category: "yearly", scheduleLabel: "כ״א בתשרי" },
  { title: "ותן טל ומטר", description: "תזכורת להתחיל לומר 'ותן טל ומטר' בז' במרחשוון (בארץ ישראל)", icon: "💧", category: "yearly", scheduleLabel: "ו׳ במרחשוון" },
];

const CATEGORY_INFO: Record<string, { label: string; icon: string }> = {
  daily: { label: "יומי", icon: "☀️" },
  weekly: { label: "שבועי", icon: "📅" },
  monthly: { label: "חודשי", icon: "🌙" },
  yearly: { label: "שנתי - חגים וצומות", icon: "🗓️" },
};

const CATEGORY_ORDER: Array<"daily" | "weekly" | "monthly" | "yearly"> = ["daily", "weekly", "monthly", "yearly"];

const RemindersSection = () => {
  const { user, loading: authLoading } = useAuth();
  const [enabled, setEnabled] = useState<Set<string>>(new Set());
  const [times, setTimes] = useState<Record<string, string>>({}); // title -> HH:MM (local edit)
  const [savedTimes, setSavedTimes] = useState<Record<string, string>>({}); // title -> persisted HH:MM
  const [savingTime, setSavingTime] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyTitle, setBusyTitle] = useState<string | null>(null);
  const [openCategories, setOpenCategories] = useState<Set<string>>(new Set());
  const { permission, requestPermission } = useBrowserReminders();

  const toggleCategory = (cat: string) => {
    setOpenCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  // Load existing reminders for this user
  useEffect(() => {
    if (!user) {
      setEnabled(new Set());
      setTimes({});
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      // נקה תזכורת ישנה שאוחדה לתוך "לימוד יומי"
      await supabase
        .from("reminders")
        .delete()
        .eq("user_id", user.id)
        .eq("title", "חמש דקות של נחת");
      const { data, error } = await supabase
        .from("reminders")
        .select("title, remind_at")
        .eq("user_id", user.id);
      if (cancelled) return;
      if (error) {
        toast({ title: "שגיאה בטעינת תזכורות", description: error.message, variant: "destructive" });
      } else if (data) {
        const flagKey = `emuna_defaults_v2_${user.id}`;
        const alreadyReset = localStorage.getItem(flagKey) === "1";

        if (!alreadyReset && data.length > 0) {
          // Auto-reset existing reminders to new default times (one-time per user)
          const updates = data.map((r) => {
            const def = DEFAULT_TIMES[r.title] || "08:00";
            return supabase
              .from("reminders")
              .update({ remind_at: timeToIsoIsrael(def) })
              .eq("user_id", user.id)
              .eq("title", r.title);
          });
          await Promise.all(updates);
          localStorage.setItem(flagKey, "1");
          setEnabled(new Set(data.map((r) => r.title)));
          const t: Record<string, string> = {};
          data.forEach((r) => { t[r.title] = DEFAULT_TIMES[r.title] || "08:00"; });
          setTimes(t);
          setSavedTimes(t);
        } else {
          setEnabled(new Set(data.map((r) => r.title)));
          const t: Record<string, string> = {};
          data.forEach((r) => { t[r.title] = isoToTimeIsrael(r.remind_at); });
          setTimes(t);
          setSavedTimes(t);
        }
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const toggle = async (reminder: Reminder) => {
    if (!user || busyTitle) return;
    const isOn = enabled.has(reminder.title);
    setBusyTitle(reminder.title);

    // Optimistic update
    setEnabled((prev) => {
      const next = new Set(prev);
      if (isOn) next.delete(reminder.title);
      else next.add(reminder.title);
      return next;
    });

    if (isOn) {
      const { error } = await supabase
        .from("reminders")
        .delete()
        .eq("user_id", user.id)
        .eq("title", reminder.title);
      if (error) {
        toast({ title: "לא ניתן להסיר תזכורת", description: error.message, variant: "destructive" });
        setEnabled((prev) => new Set(prev).add(reminder.title));
      }
    } else {
      const timeStr = times[reminder.title] || DEFAULT_TIMES[reminder.title] || "08:00";
      const { error } = await supabase.from("reminders").insert({
        user_id: user.id,
        title: reminder.title,
        description: reminder.description,
        remind_at: timeToIsoIsrael(timeStr),
      });
      if (error) {
        toast({ title: "לא ניתן לשמור תזכורת", description: error.message, variant: "destructive" });
        setEnabled((prev) => {
          const next = new Set(prev);
          next.delete(reminder.title);
          return next;
        });
      } else {
        setTimes((prev) => ({ ...prev, [reminder.title]: timeStr }));
        setSavedTimes((prev) => ({ ...prev, [reminder.title]: timeStr }));
      }
    }
    setBusyTitle(null);
  };

  const updateTime = (title: string, newTime: string) => {
    // Local edit only — saved via the save button
    setTimes((prev) => ({ ...prev, [title]: newTime }));
  };

  const saveTime = async (title: string) => {
    if (!user) return;
    const newTime = times[title];
    if (!newTime) return;
    setSavingTime(title);
    if (enabled.has(title)) {
      const { error } = await supabase
        .from("reminders")
        .update({ remind_at: timeToIsoIsrael(newTime) })
        .eq("user_id", user.id)
        .eq("title", title);
      if (error) {
        toast({ title: "לא ניתן לעדכן שעה", description: error.message, variant: "destructive" });
        setSavingTime(null);
        return;
      }
    }
    setSavedTimes((prev) => ({ ...prev, [title]: newTime }));
    toast({ title: "השעה נשמרה ✨" });
    setSavingTime(null);
  };

  const enableAll = async () => {
    if (!user || loading) return;
    setLoading(true);

    // Step 1: ask for browser permission (must run inside this user click)
    let perm: NotificationPermission | "unsupported" = permission;
    if (perm === "default") {
      perm = await requestPermission();
    }

    if (perm !== "granted") {
      setLoading(false);
      if (perm === "denied") {
        toast({
          title: "ההתראות חסומות",
          description: "פתחי הגדרות הדפדפן ואפשרי התראות לאתר הזה",
          variant: "destructive",
        });
      } else if (perm === "unsupported") {
        toast({
          title: "הדפדפן לא תומך בהתראות",
          description: "נסי בדפדפן אחר (Chrome / Safari עדכני)",
          variant: "destructive",
        });
      }
      return;
    }

    // Step 2: subscribe to Web Push (so notifications also arrive when the app is closed)
    let pushOk = false;
    if (isPushSupported()) {
      pushOk = await subscribeUserToPush();
    }

    // Step 3: send an immediate test notification so the user SEES it works
    try {
      const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : null;
      if (reg) {
        await reg.showNotification("🔔 התזכורות פעילות!", {
          body: pushOk
            ? "מעכשיו תקבלי תזכורות גם כשהאתר סגור ✨"
            : "מעכשיו תקבלי תזכורות בזמן הנכון ✨",
          icon: "/favicon.ico",
        });
      } else {
        new Notification("🔔 התזכורות פעילות!", {
          body: "מעכשיו תקבלי תזכורות לתפילות, חגים וצומות בזמן הנכון ✨",
          icon: "/favicon.ico",
        });
      }
    } catch {}

    // Step 3: enable all reminders in the DB
    const missing = REMINDERS.filter((r) => !enabled.has(r.title));
    if (missing.length === 0) {
      toast({ title: "כל התזכורות כבר פעילות ✨ — שלחנו לך התראת בדיקה" });
      setLoading(false);
      return;
    }
    const rows = missing.map((r) => ({
      user_id: user.id,
      title: r.title,
      description: r.description,
      remind_at: timeToIsoIsrael(times[r.title] || DEFAULT_TIMES[r.title] || "08:00"),
    }));
    const { error } = await supabase.from("reminders").insert(rows);
    if (error) {
      toast({ title: "שגיאה בהפעלת התזכורות", description: error.message, variant: "destructive" });
    } else {
      setEnabled(new Set(REMINDERS.map((r) => r.title)));
      const newTimes = { ...times };
      missing.forEach((r) => { newTimes[r.title] = times[r.title] || DEFAULT_TIMES[r.title] || "08:00"; });
      setTimes(newTimes);
      setSavedTimes(newTimes);
      toast({ title: `🎉 הופעלו ${missing.length} תזכורות — בדקי שקיבלת התראה!` });
    }
    setLoading(false);
  };

  const sendTestNotification = async () => {
    let perm: NotificationPermission | "unsupported" = permission;
    if (perm === "default") perm = await requestPermission();
    if (perm !== "granted") {
      toast({
        title: "ההתראות לא מאופשרות",
        description: "לחצי קודם על 'הפעילי תזכורות' ואשרי את הבקשה בדפדפן",
        variant: "destructive",
      });
      return;
    }
    const title = "🔔 בדיקת התראה";
    const options: NotificationOptions = {
      body: "מעולה! ההתראות עובדות. ככה תקבלי תזכורות בזמן 💫",
      icon: "/favicon.ico",
      badge: "/favicon.ico",
      tag: "test-notification",
    };
    try {
      // Always prefer service worker (works on mobile, iOS PWA, and desktop)
      if ("serviceWorker" in navigator) {
        // Make sure a SW is registered (register on demand if missing)
        let reg = await navigator.serviceWorker.getRegistration();
        if (!reg) {
          try {
            reg = await navigator.serviceWorker.register("/sw.js");
          } catch {}
        }
        // Wait for it to be active
        try {
          reg = await navigator.serviceWorker.ready;
        } catch {}
        if (reg) {
          await reg.showNotification(title, options);
          toast({ title: "נשלחה התראת בדיקה ✨" });
          return;
        }
      }
      // Fallback to direct Notification (desktop only, may fail in iframes)
      new Notification(title, options);
      toast({ title: "נשלחה התראת בדיקה ✨" });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("Test notification failed:", err);
      toast({
        title: "שליחת ההתראה נכשלה",
        description: msg || "ייתכן שהדפדפן חוסם התראות במכשיר זה",
        variant: "destructive",
      });
    }
  };

  const disableAll = async () => {
    if (!user || loading) return;
    setLoading(true);
    const { error } = await supabase.from("reminders").delete().eq("user_id", user.id);
    if (error) {
      toast({ title: "שגיאה בכיבוי", description: error.message, variant: "destructive" });
    } else {
      setEnabled(new Set());
      toast({ title: "כל התזכורות כובו" });
    }
    setLoading(false);
  };

  const resetTimesToDefaults = async () => {
    if (!user || loading || enabled.size === 0) return;
    setLoading(true);
    const updates = Array.from(enabled).map((title) => {
      const def = DEFAULT_TIMES[title] || "08:00";
      return supabase
        .from("reminders")
        .update({ remind_at: timeToIsoIsrael(def) })
        .eq("user_id", user.id)
        .eq("title", title);
    });
    const results = await Promise.all(updates);
    const firstErr = results.find((r) => r.error);
    if (firstErr?.error) {
      toast({ title: "שגיאה באיפוס שעות", description: firstErr.error.message, variant: "destructive" });
    } else {
      const newTimes: Record<string, string> = { ...times };
      enabled.forEach((title) => { newTimes[title] = DEFAULT_TIMES[title] || "08:00"; });
      setTimes(newTimes);
      setSavedTimes(newTimes);
      toast({ title: "✨ השעות הוחזרו לברירת מחדל" });
    }
    setLoading(false);
  };

  return (
    <section className="pt-16 pb-6 px-4 bg-card/50">
      <div className="container max-w-5xl mx-auto">
        <div className="text-center mb-3">
          <span className="inline-block text-xs font-bold tracking-wider uppercase text-primary bg-primary/10 px-3 py-1 rounded-full mb-3">
            ✨ הלב של האפליקציה
          </span>
        </div>
        <h2 className="text-4xl font-heading font-bold text-center text-foreground mb-2 flex items-center justify-center gap-3">
          <span className="relative inline-flex items-center justify-center w-12 h-12 rounded-full bg-gradient-gold shadow-gold-lg animate-pulse-glow">
            <Bell className="w-6 h-6 text-navy-deep" strokeWidth={2.5} />
            <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-destructive border-2 border-background" />
          </span>
          תזכורות יהודיות
        </h2>

        <p className="text-center text-muted-foreground mb-4 max-w-2xl mx-auto">
          לחיצה אחת מפעילה את כל התזכורות החשובות — תפילות, צומות, חגים, הדלקת נרות ועוד.
          ההתראות מגיעות בזמן הנכון, אוטומטית.
        </p>

        {authLoading ? (
          <Card className="max-w-xl mx-auto border-primary/20">
            <CardContent className="p-8 text-center text-muted-foreground">
              <Loader2 className="w-6 h-6 mx-auto animate-spin mb-2" />
              טוען...
            </CardContent>
          </Card>
        ) : !user ? (
          <Card className="max-w-xl mx-auto border-primary/40 shadow-gold-lg bg-gradient-to-b from-card to-primary/5">
            <CardContent className="p-8 text-center">
              <Lock className="w-12 h-12 mx-auto mb-4 text-primary" />
              <h3 className="text-2xl font-heading font-bold text-foreground mb-3">
                התראות אישיות זמינות רק למשתמשות רשומות
              </h3>
              <p className="text-muted-foreground mb-6">
                כדי לקבל תזכורות אישיות לתפילות, צומות וחגים - יש להירשם תחילה. ההרשמה מהירה וללא סיסמה ✨
              </p>
              <Link to="/auth">
                <button className="inline-flex items-center gap-2 bg-gradient-gold text-foreground font-bold px-8 py-4 rounded-lg text-lg shadow-gold-lg hover:shadow-gold transition-all duration-300 hover:scale-105">
                  <LogIn className="w-5 h-5" />
                  כניסה / הרשמה
                </button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="max-w-2xl mx-auto mb-6">
              <button
                onClick={enableAll}
                disabled={loading}
                className="w-full bg-gradient-gold text-foreground font-bold px-6 py-5 rounded-2xl shadow-gold-lg hover:shadow-divine transition-all duration-300 hover:scale-[1.02] text-lg disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-3"
              >
                {loading ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <Bell className="w-6 h-6" />
                )}
                הפעילי את כל התזכורות בלחיצה אחת
              </button>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
                {permission === "granted" && (
                  <button
                    onClick={sendTestNotification}
                    className="text-xs inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 transition"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    שלחי לי התראת בדיקה
                  </button>
                )}
                {/* כפתור איפוס הוסר — השעות מתעדכנות אוטומטית לברירת מחדל */}
                {enabled.size > 0 && (
                  <button
                    onClick={disableAll}
                    disabled={loading}
                    className="text-xs text-muted-foreground hover:text-destructive transition underline disabled:opacity-60"
                  >
                    כבי את כל התזכורות
                  </button>
                )}
              </div>
            </div>

            <div className="max-w-2xl mx-auto mb-10 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-center text-sm text-foreground leading-relaxed">
              {permission === "granted" ? (
                <div className="flex items-center justify-center gap-2 text-primary font-bold">
                  <Bell className="w-4 h-4" />
                  ההתראות פעילות ✨ — תקבלי תזכורות בזמן הנכון, גם כשהאתר סגור
                </div>
              ) : permission === "denied" ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-center gap-2 text-destructive font-bold">
                    <BellOff className="w-4 h-4" />
                    ההתראות חסומות בדפדפן
                  </div>
                  <p className="text-xs">
                    כדי להפעיל: לחצי על סמל 🔒 ליד כתובת האתר ← "התראות" ← "אפשר", ואז רעני את הדף.
                  </p>
                  <button
                    onClick={() => window.location.reload()}
                    className="text-xs underline text-primary hover:text-primary/80"
                  >
                    רענון הדף
                  </button>
                </div>
              ) : permission === "unsupported" ? (
                <p className="text-muted-foreground text-xs">
                  הדפדפן לא תומך בהתראות. נסי בדפדפן Chrome או Safari עדכני.
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  <Sparkles className="w-3.5 h-3.5 inline-block ml-1 text-primary" />
                  בלחיצה על הכפתור הזהב — תופיע בקשה לאישור התראות. אשרי כדי לקבל תזכורות.
                </p>
              )}
            </div>

            {CATEGORY_ORDER.map((catKey) => {
              const catInfo = CATEGORY_INFO[catKey];
              const items = REMINDERS.filter((r) => r.category === catKey);
              const isOpen = openCategories.has(catKey);
              const activeCount = items.filter((r) => enabled.has(r.title)).length;
              return (
                <div key={catKey} className="mb-3 last:mb-0">
                  <button
                    type="button"
                    onClick={() => toggleCategory(catKey)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-3 p-4 rounded-xl border border-border bg-card hover:border-primary/40 hover:shadow-gold transition-all text-right"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-gold text-navy-deep flex items-center justify-center shadow-gold">
                        {isOpen ? <Minus className="w-4 h-4" strokeWidth={3} /> : <Plus className="w-4 h-4" strokeWidth={3} />}
                      </div>
                      <h3 className="text-xl font-heading font-bold text-foreground flex items-center gap-2">
                        <span>{catInfo.icon}</span> {catInfo.label}
                      </h3>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {activeCount > 0 ? `${activeCount}/${items.length} פעילות` : `${items.length} נושאים`}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3 animate-fade-in">
                      {items.map((reminder) => {
                        const isOn = enabled.has(reminder.title);
                        const isBusy = busyTitle === reminder.title;
                        return (
                          <Card
                            key={reminder.title}
                            onClick={() => toggle(reminder)}
                            aria-disabled={isBusy}
                            className={`cursor-pointer transition-all duration-300 hover:-translate-y-0.5 ${
                              isOn
                                ? "border-primary shadow-gold bg-card"
                                : "border-border bg-card hover:border-primary/30"
                            } ${isBusy ? "opacity-70 pointer-events-none" : ""}`}
                          >
                            <CardContent className="p-4 flex items-start gap-3">
                              <span className="text-2xl mt-0.5">{reminder.icon}</span>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2 mb-1">
                                  <h4 className="font-heading font-bold text-foreground text-sm truncate">
                                    {reminder.title}
                                  </h4>
                                  <div
                                    className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center text-xs transition-all ${
                                      isOn
                                        ? "bg-gradient-gold text-foreground"
                                        : "border-2 border-border"
                                    }`}
                                  >
                                    {isBusy ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      isOn && "✓"
                                    )}
                                  </div>
                                </div>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                  {reminder.description}
                                </p>
                                <p className="mt-2 text-[11px] font-semibold text-primary bg-primary/10 rounded-full px-2 py-1 inline-flex">
                                  {reminder.fixedTime
                                    ? `⚡ ${reminder.scheduleLabel}`
                                    : reminder.scheduleLabel === "יומי"
                                    ? "תדירות: יומי"
                                    : `תאריך התראה: ${reminder.scheduleLabel}`}
                                </p>
                                {!reminder.fixedTime && (
                                  <>
                                    <div
                                      className="mt-3 flex items-center justify-between gap-2 flex-wrap"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <label className="text-[11px] text-muted-foreground">שעת התראה:</label>
                                      <DigitalTimePicker
                                        value={times[reminder.title] || DEFAULT_TIMES[reminder.title] || "08:00"}
                                        onChange={(v) => updateTime(reminder.title, v)}
                                      />
                                    </div>
                                    {(() => {
                                      const current = times[reminder.title] || DEFAULT_TIMES[reminder.title] || "08:00";
                                      const saved = savedTimes[reminder.title] || DEFAULT_TIMES[reminder.title] || "08:00";
                                      const dirty = current !== saved;
                                      if (!dirty) return null;
                                      const isSaving = savingTime === reminder.title;
                                      return (
                                        <div className="mt-2 flex justify-end" onClick={(e) => e.stopPropagation()}>
                                          <button
                                            type="button"
                                            onClick={() => saveTime(reminder.title)}
                                            disabled={isSaving}
                                            className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-gradient-gold text-navy-deep shadow-gold hover:shadow-gold-lg transition disabled:opacity-60 inline-flex items-center gap-1.5"
                                          >
                                            {isSaving ? <Loader2 className="w-3 h-3 animate-spin" /> : "💾"}
                                            שמרי שעה
                                          </button>
                                        </div>
                                      );
                                    })()}
                                  </>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {enabled.size > 0 && (
              <div className="text-center mt-6">
                <p className="text-primary font-bold text-lg mb-2">
                  ✅ נשמרו {enabled.size} תזכורות פעילות
                </p>
                <p className="text-sm text-muted-foreground">
                  התזכורות נשמרות בחשבונך וההתראות יישלחו לטלפון 📱
                </p>
              </div>
            )}
          </>
        )}
      </div>
      <PersonalRemindersSection />
      <HilulotSection />
    </section>


  );
};

export default RemindersSection;
