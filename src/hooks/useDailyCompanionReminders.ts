import { useEffect, useRef, useState } from "react";
import {
  getNotificationPermission,
  requestNotificationPermission,
  showLocalNotification,
  type NotificationPermissionState,
} from "@/lib/notifications";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { subscribeUserToPush } from "@/lib/push";

// Fire times for each stage (Israel local time)
// `reminderTitle` maps to a title recognized by the server-side cron
// (`send-push-reminders` edge function) so notifications fire even when the
// app/PWA is closed.
export const COMPANION_TIMES: Array<{
  id: string;
  hour: number;
  minute: number;
  title: string;
  body: string;
  reminderTitle: string;
  description: string;
}> = [
  {
    id: "morning",
    hour: 7,
    minute: 0,
    title: "פתיחת היום ✨",
    body: "בוקר טוב — שיהיה יום מואר ומבורך",
    reminderTitle: "תפילת שחרית",
    description: "תזכורת לתפילת שחרית בבוקר",
  },
  {
    id: "midday",
    hour: 13,
    minute: 0,
    title: "אמצע היום 💫",
    body: "רגע של עצירה — קחי נשימה ותחייכי",
    reminderTitle: "תפילת מנחה",
    description: "תזכורת לתפילת מנחה",
  },
  {
    id: "evening",
    hour: 18,
    minute: 0,
    title: "ערב 🌙",
    body: "סיכום היום — תני לעצמך רגע של הודיה",
    reminderTitle: "תפילת ערבית",
    description: "תזכורת לתפילת ערבית",
  },
  {
    id: "night",
    hour: 22,
    minute: 0,
    title: "סיום יום 🌌",
    body: "לילה טוב ומבורך 💫",
    reminderTitle: "קריאת שמע על המיטה",
    description: "תזכורת לקריאת שמע על המיטה",
  },
];

const STORAGE_KEY = "daily_companion_fired";

const todayStr = () => new Date().toISOString().slice(0, 10);

const loadFired = (): { date: string; ids: string[] } => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.date === todayStr()) return parsed;
    }
  } catch {}
  return { date: todayStr(), ids: [] };
};

const saveFired = (ids: string[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ date: todayStr(), ids }));
};

// Build an ISO timestamp for today at HH:MM in Israel timezone
const timeToIsoIsrael = (hour: number, minute: number): string => {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const y = parts.find((p) => p.type === "year")!.value;
  const mo = parts.find((p) => p.type === "month")!.value;
  const d = parts.find((p) => p.type === "day")!.value;
  // Compute IL UTC offset for today (handles DST)
  const test = new Date(`${y}-${mo}-${d}T12:00:00Z`);
  const ilHour = parseInt(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jerusalem",
      hour: "2-digit",
      hour12: false,
    }).format(test),
    10,
  );
  const offset = ilHour - 12;
  const sign = offset >= 0 ? "+" : "-";
  const off = `${sign}${String(Math.abs(offset)).padStart(2, "0")}:00`;
  return new Date(
    `${y}-${mo}-${d}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00${off}`,
  ).toISOString();
};

// Persist companion reminders to the DB so the server cron sends real push
// notifications even when the app is closed. Idempotent — safe to re-run.
const persistCompanionReminders = async () => {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  // Fetch existing rows for these titles so we don't overwrite user-customized
  // times in the main Reminders section.
  const titles = COMPANION_TIMES.map((t) => t.reminderTitle);
  const { data: existing } = await supabase
    .from("reminders")
    .select("title")
    .eq("user_id", user.id)
    .in("title", titles);
  const existingTitles = new Set((existing ?? []).map((r) => r.title));

  const toInsert = COMPANION_TIMES.filter(
    (t) => !existingTitles.has(t.reminderTitle),
  ).map((t) => ({
    user_id: user.id,
    title: t.reminderTitle,
    description: t.description,
    remind_at: timeToIsoIsrael(t.hour, t.minute),
  }));

  if (toInsert.length > 0) {
    await supabase.from("reminders").insert(toInsert);
  }
};

export const useDailyCompanionReminders = () => {
  const [permission, setPermission] = useState<NotificationPermissionState>(
    getNotificationPermission()
  );
  const firedRef = useRef<Set<string>>(new Set(loadFired().ids));

  // If permission is already granted (e.g. user enabled in a previous session),
  // make sure their server-side push subscription + reminders rows exist.
  useEffect(() => {
    if (permission !== "granted") return;
    (async () => {
      try {
        await subscribeUserToPush();
        await persistCompanionReminders();
      } catch (e) {
        console.warn("companion reminders: server-side setup failed", e);
      }
    })();
  }, [permission]);

  const enable = async () => {
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === "granted") {
      // Server-side push (works when app is closed) + persist schedule
      try {
        await subscribeUserToPush();
        await persistCompanionReminders();
      } catch (e) {
        console.warn("companion reminders: server-side setup failed", e);
      }

      showLocalNotification(
        "התזכורות הופעלו ✨",
        "תקבלי התראה בפתיחת היום, אמצע היום, ערב וסיום יום",
        "companion-enabled"
      );
      toast({
        title: "התזכורות הופעלו 🔔",
        description: "תקבלי התראה ב-7:00, 13:00, 18:00 ו-22:00",
      });
    } else if (result === "denied") {
      toast({
        title: "ההתראות נחסמו",
        description: "אפשר לאפשר ידנית בהגדרות הדפדפן",
        variant: "destructive",
      });
    }
    return result;
  };

  useEffect(() => {
    if (permission !== "granted") return;

    const tick = () => {
      const now = new Date();
      const today = todayStr();
      // Reset on new day
      const stored = loadFired();
      if (stored.date !== today) {
        firedRef.current = new Set();
        saveFired([]);
      }
      const currentMin = now.getHours() * 60 + now.getMinutes();
      for (const t of COMPANION_TIMES) {
        const target = t.hour * 60 + t.minute;
        if (currentMin >= target && currentMin <= target + 5) {
          const key = `${t.id}|${today}`;
          if (firedRef.current.has(key)) continue;
          firedRef.current.add(key);
          saveFired(Array.from(firedRef.current));
          showLocalNotification(t.title, t.body, key);
        }
      }
    };

    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [permission]);

  return { permission, enable };
};
