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
      const body = bodyWithSchedule(REMINDER_META[r.title]);
      const { error: logErr } = await supabase
        .from("push_send_log")
        .insert({ user_id: r.user_id, reminder_id: r.id, sent_for_date: ymd });
      if (logErr) {
        skipped++;
        continue;
      }

      const urlForTitle = r.title === "לימוד יומי" ? "/#daily-learning" : "/";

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
          const url = "/#personal-reminders";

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
