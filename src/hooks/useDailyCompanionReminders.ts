import { useEffect, useRef, useState } from "react";
import {
  getNotificationPermission,
  requestNotificationPermission,
  showLocalNotification,
  type NotificationPermissionState,
} from "@/lib/notifications";
import { toast } from "@/hooks/use-toast";

// Fire times for each stage (local time)
export const COMPANION_TIMES: Array<{
  id: string;
  hour: number;
  minute: number;
  title: string;
  body: string;
}> = [
  { id: "morning", hour: 7, minute: 0, title: "פתיחת היום ✨", body: "בוקר טוב — הגיע הזמן ל'מודה אני' ולפתיחת היום באור" },
  { id: "midday", hour: 13, minute: 0, title: "אמצע היום 💫", body: "רגע של עצירה — קחי נשימה והתפללי מנחה" },
  { id: "evening", hour: 18, minute: 0, title: "ערב 🌙", body: "סיכום היום ותפילת ערבית — תני לעצמך רגע של הודיה" },
  { id: "night", hour: 22, minute: 0, title: "סיום יום 🌌", body: "קריאת שמע על המיטה — לילה טוב ומבורך" },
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

export const useDailyCompanionReminders = () => {
  const [permission, setPermission] = useState<NotificationPermissionState>(
    getNotificationPermission()
  );
  const firedRef = useRef<Set<string>>(new Set(loadFired().ids));

  const enable = async () => {
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === "granted") {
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
