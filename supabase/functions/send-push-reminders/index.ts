// Send Web Push notifications for scheduled reminders.
// Invoked by a cron job every minute. Uses Israel local time.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// Body text + date-check per title. The fire time is per-user (`reminders.remind_at`).
interface ScheduleEntry {
  body: string;
  dateCheck?: "roshChodesh" | "erevRoshChodesh" | "shabbat" | "friday" | "saturday";
}

const REMINDER_META: Record<string, ScheduleEntry> = {
  "קריאת שמע בזמן": { body: "זמן קריאת שמע מתקרב 🌅" },
  "תפילת מנחה": { body: "זמן תפילת מנחה 🌤️" },
  "תפילת ערבית": { body: "זמן תפילת ערבית 🌙" },
  "תיקון חצות": { body: "זמן תיקון חצות 🕛" },
  "ברכת המזון": { body: "זכרי לברך ברכת המזון 🍞" },
  "הדלקת נרות שבת": { body: "התקרבי להדלקת נרות 🕯️", dateCheck: "friday" },
  "פרשת השבוע": { body: "שניים מקרא ואחד תרגום 📜" },
  "הבדלה": { body: "זמן הבדלה 🍷", dateCheck: "saturday" },
  "סעודה שלישית": { body: "סעודה שלישית 🥖", dateCheck: "shabbat" },
  "ראש חודש": { body: "היום ראש חודש — תפילת מוסף והלל 🌑", dateCheck: "roshChodesh" },
  "יום כיפור קטן": { body: "היום ערב ראש חודש — תפילת יום כיפור קטן 📖", dateCheck: "erevRoshChodesh" },
};

// Lightweight Hebrew-date check using Intl with hebrew calendar.
const hebrewDay = (d: Date): number => {
  const parts = new Intl.DateTimeFormat("en-u-ca-hebrew", {
    day: "numeric",
    timeZone: "Asia/Jerusalem",
  }).formatToParts(d);
  const dayPart = parts.find((p) => p.type === "day");
  return dayPart ? parseInt(dayPart.value, 10) : 0;
};

const isRoshChodesh = (d: Date): boolean => {
  const day = hebrewDay(d);
  return day === 1 || day === 30;
};

const isErevRoshChodesh = (d: Date): boolean => {
  const t = new Date(d.getTime() + 24 * 60 * 60 * 1000);
  const day = hebrewDay(t);
  return day === 1 || day === 30;
};

const israelWeekday = (d: Date): number => {
  // 0=Sun ... 6=Sat in Israel time
  const s = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jerusalem",
    weekday: "short",
  }).format(d);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(s);
};

const isShabbat = (d: Date): boolean => israelWeekday(d) === 6;
const isFriday = (d: Date): boolean => israelWeekday(d) === 5;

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
      // Apply date-check if known
      if (meta?.dateCheck === "roshChodesh" && !isRoshChodesh(now)) return false;
      if (meta?.dateCheck === "erevRoshChodesh" && !isErevRoshChodesh(now)) return false;
      if (meta?.dateCheck === "shabbat" && !isShabbat(now)) return false;
      if (meta?.dateCheck === "friday" && !isFriday(now)) return false;
      if (meta?.dateCheck === "saturday" && !isShabbat(now)) return false;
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
      const body = REMINDER_META[r.title]?.body || r.title;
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
