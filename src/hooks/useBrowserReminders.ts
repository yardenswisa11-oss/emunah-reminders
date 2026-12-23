import { useEffect, useRef, useState } from "react";
import { HDate, months } from "@hebcal/core";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { getDailyStoryBody } from "@/lib/tzaddikStories";

// ---------- Date helpers ----------
const israelDateOnly = (d: Date) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value || "1";
  return new Date(Date.UTC(Number(get("year")), Number(get("month")) - 1, Number(get("day")), 12));
};
const hd = (d: Date) => new HDate(israelDateOnly(d));
const addDays = (d: Date, n: number) => {
  const x = israelDateOnly(d);
  x.setDate(x.getDate() + n);
  return x;
};

const israelTimeParts = (d: Date) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    hour12: false,
  }).formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value || "0";
  return {
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    ymd: `${get("year")}-${get("month")}-${get("day")}`,
    weekday: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday")),
  };
};

const isRoshChodesh = (d: Date) => {
  const day = hd(d).getDate();
  return day === 1 || day === 30;
};
const isErevRoshChodesh = (d: Date) => isRoshChodesh(addDays(d, 1));
const isFriday = (d: Date) => israelTimeParts(d).weekday === 5;
const isSaturday = (d: Date) => israelTimeParts(d).weekday === 6;
const isThursday = (d: Date) => israelTimeParts(d).weekday === 4;

const onHeb = (day: number, month: number) => (d: Date) => {
  const h = hd(d);
  if (h.getDate() !== day) return false;
  if (h.getMonth() === month) return true;
  // In non-leap years Hebcal represents Adar as ADAR_I; in leap years Purim dates are ADAR_II.
  if (month === months.ADAR_II && h.getMonth() === months.ADAR_I && !h.isLeapYear()) return true;
  return false;
};
const dayBeforeHeb = (day: number, month: number) => (d: Date) =>
  onHeb(day, month)(addDays(d, 1));

const birkatLevanaWindow = (d: Date) => {
  const day = hd(d).getDate();
  return day >= 3 && day <= 15;
};
const sefiratHaOmerWindow = (d: Date) => {
  const h = hd(d);
  const m = h.getMonth(), day = h.getDate();
  if (m === months.NISAN && day >= 16) return true;
  if (m === months.IYYAR) return true;
  if (m === months.SIVAN && day <= 5) return true;
  return false;
};
const selichotWindow = (d: Date) => {
  const h = hd(d);
  if (h.getMonth() === months.ELUL) return true;
  if (h.getMonth() === months.TISHREI && h.getDate() <= 9) return true;
  return false;
};
const chanukahNight = (d: Date) => {
  const h = hd(d);
  if (h.getMonth() === months.KISLEV && h.getDate() >= 25) return true;
  if (h.getMonth() === months.TEVET && h.getDate() <= 3) return true;
  return false;
};
const elulWindow = (d: Date) => hd(d).getMonth() === months.ELUL;
const eruvTavshilin = (d: Date) => {
  const h = hd(d), m = h.getMonth(), day = h.getDate();
  const wd = israelTimeParts(d).weekday;
  const isErev =
    (m === months.ELUL && day === 29) ||
    (m === months.TISHREI && (day === 14 || day === 21)) ||
    (m === months.NISAN && (day === 14 || day === 20)) ||
    (m === months.SIVAN && day === 5);
  if (!isErev) return false;
  // Two-day YT (Rosh Hashana) — needed when erev is Wed or Thu; one-day YT — only Thu
  if (m === months.ELUL) return wd === 3 || wd === 4;
  return wd === 4;
};

interface ScheduleEntry {
  body: string | ((d: Date) => string);
  dateCheck?: (d: Date) => boolean;
  dailyDefault?: boolean; // if true and no dateCheck → fire every day
  scheduleLabel: string;
}

const resolveBody = (entry: ScheduleEntry, d: Date): string =>
  typeof entry.body === "function" ? entry.body(d) : entry.body;

const bodyWithSchedule = (entry: ScheduleEntry, d: Date = new Date()) =>
  `${resolveBody(entry, d)}\n${entry.dailyDefault ? "תדירות: יומי" : `תאריך התראה: ${entry.scheduleLabel}`}`;

const NOTIFICATION_TARGETS: Record<string, string> = {
  "לימוד יומי": "/app#daily-learning",
  "חיזוק יומי מסיפורי צדיקים": "/app#daily-strengthening",
};

const targetUrlForTitle = (title: string) => NOTIFICATION_TARGETS[title] || "/app";

const REMINDER_META: Record<string, ScheduleEntry> = {
  // Daily
  "תפילת שחרית": { body: "בוקר טוב 🌅 אל תשכחי להתפלל שחרית — תתחילי את היום בחיבור", dailyDefault: true, scheduleLabel: "יומי" },
  "קריאת שמע בזמן": { body: "🌅 זמן קריאת שמע כבר מתקרב — שלא יחלוף!", dailyDefault: true, scheduleLabel: "יומי" },
  "תפילת מנחה": { body: "🌤️ עצרי רגע באמצע היום — תפילת מנחה ממש עכשיו", dailyDefault: true, scheduleLabel: "יומי" },
  "תפילת ערבית": { body: "🌙 לפני שהיום נגמר — אל תשכחי להתפלל ערבית", dailyDefault: true, scheduleLabel: "יומי" },
  "קריאת שמע על המיטה": { body: "🛏️ רגע לפני שאת נרדמת — קריאת שמע על המיטה", dailyDefault: true, scheduleLabel: "יומי" },
  "תיקון חצות": { body: "🕛 שעת חסד מיוחדת — זמן תיקון חצות", dailyDefault: true, scheduleLabel: "יומי" },
  "ברכת המזון": { body: "🍞 אכלת לחם? אל תשכחי לברך ברכת המזון בכוונה", dailyDefault: true, scheduleLabel: "יומי" },
  "חיזוק יומי מסיפורי צדיקים": { body: (d) => getDailyStoryBody(d), dailyDefault: true, scheduleLabel: "יומי" },

  // Weekly
  "הדלקת נרות שבת": { body: "🕯️ עוד מעט שבת — התכונני להדלקת נרות בנחת", dateCheck: isFriday, scheduleLabel: "כל ערב שבת" },
  "פרשת השבוע": { body: "📜 יום חמישי — זמן לשניים מקרא ואחד תרגום לקראת שבת", dateCheck: isThursday, scheduleLabel: "כל יום חמישי" },
  "הבדלה": { body: "🍷 מוצאי שבת — אל תשכחי להבדיל לפני שתאכלי או תעשי מלאכה", dateCheck: isSaturday, scheduleLabel: "כל מוצאי שבת" },
  "הפרשת חלה": { body: "🍞 אופה חלות לשבת? אל תשכחי להפריש חלה בברכה", dateCheck: isThursday, scheduleLabel: "כל יום חמישי" },

  // Monthly
  "ברכת הלבנה": { body: "🌕 לילה זוהר — זה הזמן לברך ברכת הלבנה", dateCheck: birkatLevanaWindow, scheduleLabel: "ג׳–ט״ו בכל חודש עברי" },
  "יום כיפור קטן": { body: "📖 מחר ראש חודש — אל תשכחי תפילת יום כיפור קטן", dateCheck: isErevRoshChodesh, scheduleLabel: "ערב ראש חודש" },
  "ראש חודש": { body: "🌑 ראש חודש שמח! אל תשכחי הלל ותפילת מוסף", dateCheck: isRoshChodesh, scheduleLabel: "א׳/ל׳ בחודש עברי" },

  // Yearly — צומות (יום לפני)
  "צום גדליה": { body: "⚡ מחר צום גדליה — זכרי לאכול ולשתות לפני עלות השחר", dateCheck: dayBeforeHeb(3, months.TISHREI), scheduleLabel: "ב׳ בתשרי" },
  "צום עשרה בטבת": { body: "⚡ מחר צום עשרה בטבת — הכיני את עצמך מבעוד מועד", dateCheck: dayBeforeHeb(10, months.TEVET), scheduleLabel: "ט׳ בטבת" },
  "תענית אסתר": { body: "⚡ מחר תענית אסתר — לפני פורים נצום ונתפלל", dateCheck: dayBeforeHeb(13, months.ADAR_II), scheduleLabel: "י״ב באדר / אדר ב׳" },
  "צום י\"ז בתמוז": { body: "⚡ מחר צום י\"ז בתמוז — מתחילים ימי בין המצרים", dateCheck: dayBeforeHeb(17, months.TAMUZ), scheduleLabel: "ט״ז בתמוז" },
  "צום תשעה באב": { body: "🕯️ מחר תשעה באב — אל תשכחי סעודה מפסקת לפני שקיעה", dateCheck: dayBeforeHeb(9, months.AV), scheduleLabel: "ח׳ באב" },

  // Yearly — חגים, מועדים והכנות
  "סליחות": { body: "📯 ימי הסליחות — קומי השכם לסליחות, ימים של רחמים", dateCheck: selichotWindow, scheduleLabel: "אלול עד ערב יום כיפור" },
  "שמיעת שופר באלול": { body: "📯 כל בוקר באלול — אל תשכחי לשמוע תקיעת שופר", dateCheck: elulWindow, scheduleLabel: "כל חודש אלול" },
  "התרת נדרים": { body: "📜 ערב ראש השנה — אל תשכחי לעשות התרת נדרים בבית הכנסת", dateCheck: onHeb(29, months.ELUL), scheduleLabel: "כ״ט באלול" },
  "כפרות": { body: "🐓 מחר ערב יום כיפור — אל תשכחי לעשות כפרות (כסף או תרנגול)", dateCheck: dayBeforeHeb(9, months.TISHREI), scheduleLabel: "ח׳ בתשרי" },
  "ארבעת המינים": { body: "🌿 מחר ערב סוכות — אל תשכחי להכין לולב, אתרוג, הדס וערבה", dateCheck: dayBeforeHeb(14, months.TISHREI), scheduleLabel: "י״ג בתשרי" },
  "הושענא רבה": { body: "🌿 הלילה הושענא רבה — תיקון ליל ואמירת תהילים", dateCheck: dayBeforeHeb(21, months.TISHREI), scheduleLabel: "כ׳ בתשרי" },
  "עירוב תבשילין": { body: "🍲 השנה החג סמוך לשבת — אל תשכחי לעשות עירוב תבשילין כדי שתוכלי להכין לשבת מהחג", dateCheck: eruvTavshilin, scheduleLabel: "ערב יום טוב הסמוך לשבת" },
  "חנוכה - הדלקת נרות": { body: "🕎 הגיע זמן הדלקת נרות חנוכה — אל תפספסי!", dateCheck: chanukahNight, scheduleLabel: "ימי חנוכה בלבד" },
  "ט\"ו בשבט": { body: "🌳 מחר ט\"ו בשבט — ראש השנה לאילנות, נהוג לאכול מפירות הארץ", dateCheck: dayBeforeHeb(15, months.SHVAT), scheduleLabel: "י״ד בשבט" },
  "משלוח מנות ומתנות לאביונים": { body: "🎭 מחר פורים שמח! אל תשכחי משלוח מנות ומתנות לאביונים", dateCheck: dayBeforeHeb(14, months.ADAR_II), scheduleLabel: "י״ג באדר / אדר ב׳" },
  "מכירת חמץ": { body: "🍞 ניסן הגיע — אל תשכחי למכור את החמץ דרך הרב לפני פסח", dateCheck: onHeb(1, months.NISAN), scheduleLabel: "א׳ בניסן" },
  "בדיקת חמץ": { body: "🔍 הערב בדיקת חמץ — אל תשכחי לקיים את המצווה לאור הנר", dateCheck: dayBeforeHeb(14, months.NISAN), scheduleLabel: "י״ג בניסן" },
  "תענית בכורות": { body: "⚡ הבוקר תענית בכורות — אם יש בכור במשפחה, זכרי על סיום מסכת", dateCheck: onHeb(14, months.NISAN), scheduleLabel: "י״ד בניסן בבוקר" },
  "ביעור חמץ": { body: "🔥 הבוקר ביעור חמץ — אל תשכחי לשרוף את שאריות החמץ עד סוף הזמן", dateCheck: onHeb(14, months.NISAN), scheduleLabel: "י״ד בניסן בבוקר" },
  "ספירת העומר": { body: "✨ אל תשכחי לספור את העומר הלילה — בברכה ובכוונה", dateCheck: sefiratHaOmerWindow, scheduleLabel: "ט״ז ניסן–ה׳ סיוון" },
  "ל\"ג בעומר": { body: "🔥 מחר ל\"ג בעומר — יום שמחה ושל הילולת רשב\"י", dateCheck: dayBeforeHeb(18, months.IYYAR), scheduleLabel: "י״ז באייר" },
  "תיקון ליל שבועות": { body: "📚 מחר שבועות — תיקון ליל שבועות, נישאר ערים ללמוד", dateCheck: dayBeforeHeb(6, months.SIVAN), scheduleLabel: "ה׳ בסיוון" },
  "ט\"ו באב": { body: "💞 מחר ט\"ו באב — יום שמחה ואהבה בעם ישראל", dateCheck: dayBeforeHeb(15, months.AV), scheduleLabel: "י״ד באב" },
  "משיב הרוח / טל": { body: "🌧️ מחר שמיני עצרת — מתחילים לומר 'משיב הרוח ומוריד הגשם'", dateCheck: dayBeforeHeb(22, months.TISHREI), scheduleLabel: "כ״א בתשרי" },
  "ותן טל ומטר": { body: "💧 מחר ז' במרחשוון — מתחילים לומר 'ותן טל ומטר לברכה'", dateCheck: dayBeforeHeb(7, months.CHESHVAN), scheduleLabel: "ו׳ במרחשוון" },
};

type FireKey = string; // `${title}|${YYYY-MM-DD}`
let browserReminderLoopActive = false;

export const useBrowserReminders = () => {
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(
    typeof Notification === "undefined" ? "unsupported" : Notification.permission,
  );
  const firedRef = useRef<Set<FireKey>>(new Set());

  // Restore "already fired today" set from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem("emuna_fired_reminders");
      if (raw) {
        const parsed = JSON.parse(raw) as { date: string; keys: string[] };
        const today = israelTimeParts(new Date()).ymd;
        if (parsed.date === today) firedRef.current = new Set(parsed.keys);
      }
    } catch {}
  }, []);

  const persistFired = () => {
    try {
      const today = israelTimeParts(new Date()).ymd;
      localStorage.setItem(
        "emuna_fired_reminders",
        JSON.stringify({ date: today, keys: Array.from(firedRef.current) }),
      );
    } catch {}
  };

  // Show notification via Service Worker (works on mobile) with fallback to direct Notification (desktop)
  const showNotif = async (title: string, options: NotificationOptions) => {
    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.showNotification(title, options);
          return;
        }
      }
      const notification = new Notification(title, options);
      notification.onclick = () => {
        const dataUrl = typeof options.data === "object" && options.data && "url" in options.data
          ? String((options.data as { url?: string }).url || "")
          : "";
        window.focus();
        window.location.href = dataUrl || targetUrlForTitle(title);
      };
    } catch (e) {
      console.warn("Notification failed:", e);
    }
  };

  const requestPermission = async () => {
    if (typeof Notification === "undefined") {
      toast({
        title: "הדפדפן לא תומך בהתראות",
        description: "נסי בדפדפן אחר או בנייד",
        variant: "destructive",
      });
      return "unsupported" as const;
    }
    if (Notification.permission === "granted") {
      setPermission("granted");
      return "granted" as const;
    }
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === "granted") {
      await showNotif("באמונה שלמה ✨", {
        body: "ההתראות הופעלו! נשלח לך תזכורות בזמנים המתאימים 🔔",
        icon: "/favicon.ico",
      });
      toast({ title: "ההתראות הופעלו 🔔", description: "תקבלי תזכורות גם כשהאתר פתוח ברקע" });
    } else if (result === "denied") {
      toast({
        title: "ההתראות נחסמו",
        description: "אפשר לאפשר ידנית בהגדרות הדפדפן",
        variant: "destructive",
      });
    }
    return result;
  };

  // Polling loop
  useEffect(() => {
    if (permission !== "granted") return;
    if (browserReminderLoopActive) return;
    browserReminderLoopActive = true;

    let stopped = false;

    const checkReminders = async () => {
      if (stopped) return;
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || stopped) return;

      const { data: reminders, error } = await supabase
        .from("reminders")
        .select("title, remind_at")
        .eq("user_id", user.id);
      if (error || !reminders || stopped) return;

      const now = new Date();
      const { hour, minute, ymd: today, weekday } = israelTimeParts(now);
      const currentMin = hour * 60 + minute;

      // Shomer Shabbat: no reminders at all from Friday 18:00 until Saturday 20:30
      const isShabbatWindow =
        (weekday === 5 && currentMin >= 18 * 60) ||
        (weekday === 6 && currentMin < 20 * 60 + 30);
      if (isShabbatWindow) return;

      // Reset fired set if day changed
      const lastDate = (() => {
        try {
          const raw = localStorage.getItem("emuna_fired_reminders");
          return raw ? (JSON.parse(raw) as { date: string }).date : null;
        } catch {
          return null;
        }
      })();
      if (lastDate && lastDate !== today) {
        firedRef.current = new Set();
      }

      for (const r of reminders) {
        const meta = REMINDER_META[r.title];
        if (!meta) continue; // unknown title — don't auto-fire
        if (meta.dateCheck && !meta.dateCheck(now)) continue;
        if (!meta.dateCheck && !meta.dailyDefault) continue;
        // Read user-chosen time from remind_at
        const remindDate = new Date(r.remind_at);
        const reminderTime = israelTimeParts(remindDate);
        const targetMin = reminderTime.hour * 60 + reminderTime.minute;
        // Fire if current time is within the target minute (or up to 5 min after, in case tab was hidden)
        if (currentMin >= targetMin && currentMin <= targetMin + 5) {
          const key = `${r.title}|${today}`;
          if (firedRef.current.has(key)) continue;
          firedRef.current.add(key);
          persistFired();
          const urlForTitle = targetUrlForTitle(r.title);
          await showNotif(r.title, {
            body: bodyWithSchedule(meta),
            icon: "/favicon.ico",
            tag: key,
            data: { url: urlForTitle },
          } as NotificationOptions);
        }
      }

      // ---------- Personal reminders (user-created) ----------
      const { data: personal } = await supabase
        .from("personal_reminders")
        .select("id, title, description, recurrence, remind_time, remind_date, weekday, day_of_month, is_active")
        .eq("user_id", user.id)
        .eq("is_active", true);
      if (personal && !stopped) {
        const todayDayOfMonth = Number(today.split("-")[2]);
        for (const p of personal as any[]) {
          if (p.recurrence === "once" && p.remind_date !== today) continue;
          if (p.recurrence === "weekly" && Number(p.weekday) !== weekday) continue;
          if (p.recurrence === "monthly" && Number(p.day_of_month) !== todayDayOfMonth) continue;
          const [hStr, mStr] = String(p.remind_time || "00:00").split(":");
          const targetMin = (parseInt(hStr, 10) || 0) * 60 + (parseInt(mStr, 10) || 0);
          if (currentMin < targetMin || currentMin > targetMin + 5) continue;
          const key = `personal-${p.id}|${today}`;
          if (firedRef.current.has(key)) continue;
          firedRef.current.add(key);
          persistFired();
          await showNotif(p.title, {
            body: p.description || "תזכורת אישית",
            icon: "/favicon.ico",
            tag: key,
          });
        }
      }
    };

    // Run immediately, then every 60s
    checkReminders();
    const id = window.setInterval(checkReminders, 60_000);
    return () => {
      stopped = true;
      browserReminderLoopActive = false;
      window.clearInterval(id);
    };
  }, [permission]);

  return { permission, requestPermission };
};
