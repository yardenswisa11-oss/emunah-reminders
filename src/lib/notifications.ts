// Local browser notifications - works while site is open (including in background tabs)
// No service worker / VAPID required

export type NotificationPermissionState = "default" | "granted" | "denied" | "unsupported";

export const getNotificationPermission = (): NotificationPermissionState => {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission as NotificationPermissionState;
};

export const requestNotificationPermission = async (): Promise<NotificationPermissionState> => {
  if (!("Notification" in window)) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";
  const result = await Notification.requestPermission();
  return result as NotificationPermissionState;
};

export const showLocalNotification = (title: string, body?: string, tag?: string) => {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  try {
    new Notification(title, {
      body,
      tag,
      icon: "/favicon.ico",
      badge: "/favicon.ico",
      lang: "he",
      dir: "rtl",
    });
  } catch (e) {
    console.warn("Notification failed:", e);
  }
};

interface ScheduledReminder {
  id: string;
  title: string;
  description?: string;
  remindAt: Date;
}

// Schedules upcoming reminders via setTimeout. Only schedules events within the next 24h
// to avoid memory issues. Returns a cleanup function.
export const scheduleLocalReminders = (reminders: ScheduledReminder[]): (() => void) => {
  const timers: number[] = [];
  const now = Date.now();
  const horizonMs = 24 * 60 * 60 * 1000;

  reminders.forEach((r) => {
    const delay = r.remindAt.getTime() - now;
    if (delay > 0 && delay <= horizonMs) {
      const timer = window.setTimeout(() => {
        showLocalNotification(`🔔 ${r.title}`, r.description, r.id);
      }, delay);
      timers.push(timer);
    }
  });

  return () => timers.forEach((t) => window.clearTimeout(t));
};
