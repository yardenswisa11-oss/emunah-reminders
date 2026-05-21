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
  body: string;
  dateCheck?: DateCheck;
  dailyDefault?: boolean;
  scheduleLabel: string;
}

const bodyWithSchedule = (entry: ScheduleEntry) =>
  `${entry.body}\n${entry.dailyDefault ? "תדירות: יומי" : `תאריך התראה: ${entry.scheduleLabel}`}`;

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
// Reminder fires on the day each candle should be lit at sunset.
const chanukahNight = (d: Date): boolean => {
  const h = hd(d);
  // Night 1 = evening of 24 Kislev → reminder during day 24 Kislev (we fire whole 25 etc.)
  // Simplify: 25-30 Kislev OR 1-3 Tevet (covers all 8 nights in both 29/30-day Kislev)
  if (h.getMonth() === months.KISLEV && h.getDate() >= 25) return true;
  if (h.getMonth() === months.TEVET && h.getDate() <= 3) return true;
  return false;
};

// Body text + per-title date filter. The fire time is per-user (`reminders.remind_at`).
const REMINDER_META: Record<string, ScheduleEntry> = {
  // ---- Daily (no dateCheck) ----
  "תפילת שחרית": { body: "זמן תפילת שחרית 🌅", dailyDefault: true, scheduleLabel: "יומי" },
  "קריאת שמע בזמן": { body: "זמן קריאת שמע מתקרב 🌅", dailyDefault: true, scheduleLabel: "יומי" },
  "תפילת מנחה": { body: "זמן תפילת מנחה 🌤️", dailyDefault: true, scheduleLabel: "יומי" },
  "תפילת ערבית": { body: "זמן תפילת ערבית 🌙", dailyDefault: true, scheduleLabel: "יומי" },
  "קריאת שמע על המיטה": { body: "זמן קריאת שמע על המיטה 🛏️", dailyDefault: true, scheduleLabel: "יומי" },
  "תיקון חצות": { body: "זמן תיקון חצות 🕛", dailyDefault: true, scheduleLabel: "יומי" },
  "ברכת המזון": { body: "זכרי לברך ברכת המזון 🍞", dailyDefault: true, scheduleLabel: "יומי" },

  // ---- Weekly ----
  "הדלקת נרות שבת": { body: "התקרבי להדלקת נרות 🕯️", dateCheck: onWeekday(5), scheduleLabel: "כל ערב שבת" },
  "פרשת השבוע": { body: "שניים מקרא ואחד תרגום 📜", dateCheck: onWeekday(4), scheduleLabel: "כל יום חמישי" },
  "הבדלה": { body: "זמן הבדלה 🍷", dateCheck: onWeekday(6), scheduleLabel: "כל מוצאי שבת" },

  // ---- Monthly (Hebrew calendar) ----
  "ברכת הלבנה": { body: "זכרי לברך ברכת הלבנה 🌕", dateCheck: birkatLevanaWindow, scheduleLabel: "ג׳–ט״ו בכל חודש עברי" },
  "יום כיפור קטן": { body: "מחר ראש חודש — תפילת יום כיפור קטן 📖", dateCheck: isErevRoshChodesh, scheduleLabel: "ערב ראש חודש" },
  "ראש חודש": { body: "היום ראש חודש — תפילת מוסף והלל 🌑", dateCheck: isRoshChodesh, scheduleLabel: "א׳/ל׳ בחודש עברי" },

  // ---- Yearly: צומות — תזכורת יום לפני ----
  "צום גדליה": { body: "מחר צום גדליה (ג' בתשרי) ⚡", dateCheck: dayBeforeHeb(3, months.TISHREI), scheduleLabel: "ב׳ בתשרי" },
  "צום עשרה בטבת": { body: "מחר צום עשרה בטבת ⚡", dateCheck: dayBeforeHeb(10, months.TEVET), scheduleLabel: "ט׳ בטבת" },
  "תענית אסתר": { body: "מחר תענית אסתר ⚡", dateCheck: dayBeforeHeb(13, months.ADAR_II), scheduleLabel: "י״ב באדר / אדר ב׳" },
  "צום י\"ז בתמוז": { body: "מחר צום י\"ז בתמוז — תחילת ימי בין המצרים ⚡", dateCheck: dayBeforeHeb(17, months.TAMUZ), scheduleLabel: "ט״ז בתמוז" },
  "צום תשעה באב": { body: "מחר תשעה באב — הכיני סעודה מפסקת 🕯️", dateCheck: dayBeforeHeb(9, months.AV), scheduleLabel: "ח׳ באב" },

  // ---- Yearly: חגים ומועדים — תזכורת יום לפני ----
  "סליחות": { body: "תקופת הסליחות — הכיני את עצמך 📯", dateCheck: selichotWindow, scheduleLabel: "אלול עד ערב יום כיפור" },
  "כפרות": { body: "מחר ערב יום כיפור — זמן כפרות 🐓", dateCheck: dayBeforeHeb(9, months.TISHREI), scheduleLabel: "ח׳ בתשרי" },
  "ארבעת המינים": { body: "מחר ערב סוכות — הכיני לולב, אתרוג, הדס וערבה 🌿", dateCheck: dayBeforeHeb(14, months.TISHREI), scheduleLabel: "י״ג בתשרי" },
  "הושענא רבה": { body: "מחר הושענא רבה — תיקון ליל ואמירת תהילים 🌿", dateCheck: dayBeforeHeb(21, months.TISHREI), scheduleLabel: "כ׳ בתשרי" },
  "חנוכה - הדלקת נרות": { body: "זמן הדלקת נרות חנוכה 🕎", dateCheck: chanukahNight, scheduleLabel: "ימי חנוכה בלבד" },
  "משלוח מנות ומתנות לאביונים": { body: "מחר פורים — הכיני משלוחי מנות ומתנות לאביונים 🎭", dateCheck: dayBeforeHeb(14, months.ADAR_II), scheduleLabel: "י״ג באדר / אדר ב׳" },
  "בדיקת חמץ": { body: "הערב בדיקת חמץ (ליל י\"ד בניסן) 🔍", dateCheck: dayBeforeHeb(14, months.NISAN), scheduleLabel: "י״ג בניסן" },
  "ספירת העומר": { body: "זמן ספירת העומר ✨", dateCheck: sefiratHaOmerWindow, scheduleLabel: "ט״ז ניסן–ה׳ סיוון" },
  "תיקון ליל שבועות": { body: "מחר שבועות — תיקון ליל ולימוד 📚", dateCheck: dayBeforeHeb(6, months.SIVAN), scheduleLabel: "ה׳ בסיוון" },
  "משיב הרוח / טל": { body: "מחר שמיני עצרת — מתחילים 'משיב הרוח ומוריד הגשם' 🌧️", dateCheck: dayBeforeHeb(22, months.TISHREI), scheduleLabel: "כ״א בתשרי" },
  "ותן טל ומטר": { body: "מחר ז' במרחשוון — מתחילים 'ותן טל ומטר לברכה' 💧", dateCheck: dayBeforeHeb(7, months.CHESHVAN), scheduleLabel: "ו׳ במרחשוון" },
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

    // Fetch all reminders and filter by their per-user remind_at vs Israel current time
    const { data: allReminders } = await supabase
      .from("reminders")
      .select("id, user_id, title, remind_at");
    if (!allReminders || allReminders.length === 0) {
      return new Response(JSON.stringify({ ok: true, due: 0, sent: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const dueReminders = allReminders.filter((r) => {
      const meta = REMINDER_META[r.title];
      if (!meta) return false;
      // Apply per-title date filter if defined
      if (meta.dateCheck && !meta.dateCheck(now)) return false;
      if (!meta.dateCheck && !meta.dailyDefault) return false;
      const { h, m } = ilHourMin(r.remind_at);
      const target = h * 60 + m;
      const diff = currentMin - target;
      return diff >= 0 && diff <= 5;
    });

    if (dueReminders.length === 0) {
      return new Response(JSON.stringify({ ok: true, due: 0, sent: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // For each due reminder, get all subscriptions, send & log
    let sent = 0;
    let skipped = 0;
    let failed = 0;
    const invalidEndpoints: string[] = [];

    const userIds = Array.from(new Set(dueReminders.map((r) => r.user_id)));
    const { data: subs } = await supabase
      .from("push_subscriptions")
      .select("user_id, endpoint, p256dh, auth")
      .in("user_id", userIds);

    for (const r of dueReminders) {
      const body = bodyWithSchedule(REMINDER_META[r.title]);
      const { error: logErr } = await supabase
        .from("push_send_log")
        .insert({ user_id: r.user_id, reminder_id: r.id, sent_for_date: ymd });
      if (logErr) {
        skipped++;
        continue;
      }

      await supabase.from("in_app_notifications").insert({
        user_id: r.user_id,
        title: r.title,
        body,
        url: "/",
      });

      const userSubs = (subs || []).filter((s) => s.user_id === r.user_id);
      const payload = JSON.stringify({
        title: r.title,
        body,
        tag: `${r.title}-${ymd}`,
        url: "/",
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

    // Clean up dead subscriptions
    if (invalidEndpoints.length > 0) {
      await supabase
        .from("push_subscriptions")
        .delete()
        .in("endpoint", invalidEndpoints);
    }

    return new Response(
      JSON.stringify({ ok: true, due: dueReminders.length, sent, skipped, failed }),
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
