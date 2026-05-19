// Send Web Push notifications for scheduled reminders.
// Invoked by a cron job every minute. Uses Israel local time.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// Must match the client schedule in src/hooks/useBrowserReminders.ts
interface ScheduleEntry {
  hour: number;
  minute: number;
  body: string;
  dateCheck?: "roshChodesh" | "erevRoshChodesh" | "shabbat" | "friday" | "saturday";
}

const REMINDER_SCHEDULE: Record<string, ScheduleEntry> = {
  "קריאת שמע בזמן": { hour: 8, minute: 0, body: "זמן קריאת שמע מתקרב 🌅" },
  "תפילת מנחה": { hour: 14, minute: 30, body: "זמן תפילת מנחה 🌤️" },
  "תפילת ערבית": { hour: 20, minute: 0, body: "זמן תפילת ערבית 🌙" },
  "תיקון חצות": { hour: 0, minute: 0, body: "זמן תיקון חצות 🕛" },
  "ברכת המזון": { hour: 13, minute: 0, body: "זכרי לברך ברכת המזון 🍞" },
  "הדלקת נרות שבת": { hour: 17, minute: 30, body: "התקרבי להדלקת נרות 🕯️", dateCheck: "friday" },
  "פרשת השבוע": { hour: 10, minute: 0, body: "שניים מקרא ואחד תרגום 📜" },
  "הבדלה": { hour: 20, minute: 30, body: "זמן הבדלה 🍷", dateCheck: "saturday" },
  "סעודה שלישית": { hour: 16, minute: 0, body: "סעודה שלישית 🥖", dateCheck: "shabbat" },
  "ראש חודש": {
    hour: 7,
    minute: 30,
    body: "היום ראש חודש — תפילת מוסף והלל 🌑",
    dateCheck: "roshChodesh",
  },
  "יום כיפור קטן": {
    hour: 13,
    minute: 0,
    body: "היום ערב ראש חודש — תפילת יום כיפור קטן 📖",
    dateCheck: "erevRoshChodesh",
  },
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

    // Find titles whose scheduled time is within the last 5 minutes
    const dueTitles: string[] = [];
    for (const [title, sched] of Object.entries(REMINDER_SCHEDULE)) {
      const target = sched.hour * 60 + sched.minute;
      const diff = currentMin - target;
      if (diff < 0 || diff > 5) continue;
      if (sched.dateCheck === "roshChodesh" && !isRoshChodesh(now)) continue;
      if (sched.dateCheck === "erevRoshChodesh" && !isErevRoshChodesh(now)) continue;
      if (sched.dateCheck === "shabbat" && !isShabbat(now)) continue;
      if (sched.dateCheck === "friday" && !isFriday(now)) continue;
      if (sched.dateCheck === "saturday" && !isShabbat(now)) continue;
      dueTitles.push(title);
    }

    if (dueTitles.length === 0) {
      return new Response(JSON.stringify({ ok: true, dueTitles: [], sent: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // For each due title, get all reminders + subscriptions, send & log
    let sent = 0;
    let skipped = 0;
    let failed = 0;
    const invalidEndpoints: string[] = [];

    for (const title of dueTitles) {
      const sched = REMINDER_SCHEDULE[title];
      const { data: reminders } = await supabase
        .from("reminders")
        .select("id, user_id, title")
        .eq("title", title);
      if (!reminders || reminders.length === 0) continue;

      const userIds = Array.from(new Set(reminders.map((r) => r.user_id)));
      const { data: subs } = await supabase
        .from("push_subscriptions")
        .select("user_id, endpoint, p256dh, auth")
        .in("user_id", userIds);

      // Try to dedupe by inserting into push_send_log first
      for (const r of reminders) {
        const { error: logErr } = await supabase
          .from("push_send_log")
          .insert({ user_id: r.user_id, reminder_id: r.id, sent_for_date: ymd });
        if (logErr) {
          // Unique violation = already sent today
          skipped++;
          continue;
        }

        // Always create in-app notification (bell)
        await supabase.from("in_app_notifications").insert({
          user_id: r.user_id,
          title: r.title,
          body: sched.body,
          url: "/",
        });

        const userSubs = (subs || []).filter((s) => s.user_id === r.user_id);
        const payload = JSON.stringify({
          title: r.title,
          body: sched.body,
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
    }

    // Clean up dead subscriptions
    if (invalidEndpoints.length > 0) {
      await supabase
        .from("push_subscriptions")
        .delete()
        .in("endpoint", invalidEndpoints);
    }

    return new Response(
      JSON.stringify({ ok: true, dueTitles, sent, skipped, failed }),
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
