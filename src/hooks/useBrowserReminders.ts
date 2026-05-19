import { useEffect, useRef, useState } from "react";
import { HDate } from "@hebcal/core";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

// Date-aware checks: only fire on dates matching the rule
const isRoshChodesh = (d: Date): boolean => {
  const h = new HDate(d);
  const day = h.getDate();
  // RC = 1st of month, or 30th of previous month (when month has 30 days)
  if (day === 1) return true;
  if (day === 30) return true;
  return false;
};

const isFriday = (d: Date): boolean => d.getDay() === 5;
const isSaturday = (d: Date): boolean => d.getDay() === 6;

const isErevRoshChodesh = (d: Date): boolean => {
  // Reminder the day before RC
  const tomorrow = new Date(d);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const h = new HDate(tomorrow);
  return h.getDate() === 1 || h.getDate() === 30;
};

/**
 * Browser-based reminders (no API needed).
 * - Asks for Notification permission once
 * - Polls active reminders every minute while the app is open
 * - Fires a native browser notification at the configured time for each reminder title
 *
 * Default schedule per reminder title (HH:MM, 24h, local time).
 * If a title is missing here it won't auto-fire (user can still see it in the list).
 */
interface ScheduleEntry {
  hour: number;
  minute: number;
  body: string;
  dateCheck?: (d: Date) => boolean; // if defined, only fire when true
}

const REMINDER_SCHEDULE: Record<string, ScheduleEntry> = {
  "קריאת שמע בזמן": { hour: 8, minute: 0, body: "זמן קריאת שמע מתקרב 🌅" },
  "תפילת מנחה": { hour: 14, minute: 30, body: "זמן תפילת מנחה 🌤️" },
  "תפילת ערבית": { hour: 20, minute: 0, body: "זמן תפילת ערבית 🌙" },
  "תיקון חצות": { hour: 0, minute: 0, body: "זמן תיקון חצות 🕛" },
  "ברכת המזון": { hour: 13, minute: 0, body: "זכרי לברך ברכת המזון 🍞" },
  "הדלקת נרות שבת": { hour: 17, minute: 30, body: "התקרבי להדלקת נרות 🕯️", dateCheck: isFriday },
  "פרשת השבוע": { hour: 10, minute: 0, body: "שניים מקרא ואחד תרגום 📜" },
  "הבדלה": { hour: 20, minute: 30, body: "זמן הבדלה 🍷", dateCheck: isSaturday },
  "סעודה שלישית": { hour: 16, minute: 0, body: "סעודה שלישית 🥖", dateCheck: isSaturday },
  "ראש חודש": {
    hour: 7,
    minute: 30,
    body: "היום ראש חודש — תפילת מוסף והלל 🌑",
    dateCheck: isRoshChodesh,
  },
  "יום כיפור קטן": {
    hour: 13,
    minute: 0,
    body: "היום ערב ראש חודש — תפילת יום כיפור קטן 📖",
    dateCheck: isErevRoshChodesh,
  },
};

type FireKey = string; // `${title}|${YYYY-MM-DD}`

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
        const today = new Date().toISOString().slice(0, 10);
        if (parsed.date === today) firedRef.current = new Set(parsed.keys);
      }
    } catch {}
  }, []);

  const persistFired = () => {
    try {
      const today = new Date().toISOString().slice(0, 10);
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
      new Notification(title, options);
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

    let stopped = false;

    const checkReminders = async () => {
      if (stopped) return;
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || stopped) return;

      const { data: reminders, error } = await supabase
        .from("reminders")
        .select("title")
        .eq("user_id", user.id);
      if (error || !reminders || stopped) return;

      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      const currentMin = now.getHours() * 60 + now.getMinutes();

      // Shomer Shabbat: no reminders at all from Friday 18:00 until Saturday 20:30
      const dow = now.getDay(); // 0=Sun..6=Sat
      const isShabbatWindow =
        (dow === 5 && currentMin >= 18 * 60) ||
        (dow === 6 && currentMin < 20 * 60 + 30);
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
        const sched = REMINDER_SCHEDULE[r.title];
        if (!sched) continue;
        if (sched.dateCheck && !sched.dateCheck(now)) continue;
        const targetMin = sched.hour * 60 + sched.minute;
        // Fire if current time is within the target minute (or up to 5 min after, in case tab was hidden)
        if (currentMin >= targetMin && currentMin <= targetMin + 5) {
          const key = `${r.title}|${today}`;
          if (firedRef.current.has(key)) continue;
          firedRef.current.add(key);
          persistFired();
          await showNotif(r.title, {
            body: sched.body,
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
      window.clearInterval(id);
    };
  }, [permission]);

  return { permission, requestPermission };
};
