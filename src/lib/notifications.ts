// Local browser notifications - works while site is open (including in background tabs)
// On mobile (especially iOS), works best when the app is installed to the home screen (PWA).

export type NotificationPermissionState = "default" | "granted" | "denied" | "unsupported";

export const getNotificationPermission = (): NotificationPermissionState => {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission as NotificationPermissionState;
};

export const requestNotificationPermission = async (): Promise<NotificationPermissionState> => {
  if (!("Notification" in window)) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";
  try {
    const result = await Notification.requestPermission();
    return result as NotificationPermissionState;
  } catch {
    return "denied";
  }
};

export const showLocalNotification = (title: string, body?: string, tag?: string) => {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  try {
    new Notification(title, {
      body,
      tag,
      icon: "/favicon.png",
      badge: "/favicon.png",
      lang: "he",
      dir: "rtl",
    });
    // Vibrate on mobile if supported
    if ("vibrate" in navigator) {
      try { navigator.vibrate([200, 100, 200]); } catch { /* noop */ }
    }
  } catch (e) {
    console.warn("Notification failed:", e);
  }
};

// ---------- Recurring reminder scheduler (runs while the page is open) ----------

export type ReminderCategory = "daily" | "weekly" | "monthly" | "yearly";

export interface RecurringReminder {
  id: string;
  title: string;
  description?: string;
  category: ReminderCategory;
}

// Default fire-times by category (local time)
const TIME_BY_CATEGORY: Record<ReminderCategory, { hour: number; minute: number }> = {
  daily: { hour: 8, minute: 0 },
  weekly: { hour: 8, minute: 0 },   // every Friday morning
  monthly: { hour: 8, minute: 0 },  // first of month
  yearly: { hour: 8, minute: 0 },   // anniversary
};

// Compute next fire time for a reminder. We stagger reminders within the same category
// by `index` minutes so they don't all blast at once.
const nextFireTime = (cat: ReminderCategory, index: number, from = new Date()): Date => {
  const { hour, minute } = TIME_BY_CATEGORY[cat];
  const next = new Date(from);
  next.setHours(hour, minute + index, 0, 0);

  if (cat === "daily") {
    if (next.getTime() <= from.getTime()) next.setDate(next.getDate() + 1);
    return next;
  }
  if (cat === "weekly") {
    // Friday = 5
    const day = next.getDay();
    const delta = (5 - day + 7) % 7;
    next.setDate(next.getDate() + delta);
    if (next.getTime() <= from.getTime()) next.setDate(next.getDate() + 7);
    return next;
  }
  if (cat === "monthly") {
    next.setDate(1);
    if (next.getTime() <= from.getTime()) next.setMonth(next.getMonth() + 1);
    return next;
  }
  // yearly — for simplicity fire on Jan 1 (placeholder; specific Jewish dates vary)
  next.setMonth(0, 1);
  if (next.getTime() <= from.getTime()) next.setFullYear(next.getFullYear() + 1);
  return next;
};

// Schedules recurring reminders. Each reminder schedules its next occurrence on fire.
// Returns a cleanup function that cancels all pending timers.
export const scheduleRecurringReminders = (reminders: RecurringReminder[]): (() => void) => {
  const timers = new Set<number>();
  let cancelled = false;

  // Group by category to compute stagger index
  const byCategory: Record<ReminderCategory, RecurringReminder[]> = {
    daily: [], weekly: [], monthly: [], yearly: [],
  };
  reminders.forEach((r) => byCategory[r.category].push(r));

  const scheduleOne = (r: RecurringReminder, index: number) => {
    if (cancelled) return;
    const fireAt = nextFireTime(r.category, index);
    const delay = fireAt.getTime() - Date.now();
    // setTimeout caps around ~24.8 days; for longer delays we re-check every day.
    const ONE_DAY = 24 * 60 * 60 * 1000;
    const waitFor = Math.min(delay, ONE_DAY);

    const timer = window.setTimeout(() => {
      timers.delete(timer);
      if (cancelled) return;
      if (delay <= ONE_DAY) {
        showLocalNotification(`🔔 ${r.title}`, r.description, r.id);
      }
      // Re-schedule the next occurrence
      scheduleOne(r, index);
    }, Math.max(waitFor, 1000));
    timers.add(timer);
  };

  (Object.keys(byCategory) as ReminderCategory[]).forEach((cat) => {
    byCategory[cat].forEach((r, i) => scheduleOne(r, i));
  });

  return () => {
    cancelled = true;
    timers.forEach((t) => window.clearTimeout(t));
    timers.clear();
  };
};

// Detect whether the app is running as an installed PWA (home-screen launch)
export const isStandalonePWA = (): boolean => {
  if (typeof window === "undefined") return false;
  // iOS Safari
  // @ts-ignore
  if (window.navigator.standalone === true) return true;
  return window.matchMedia?.("(display-mode: standalone)").matches ?? false;
};

export const isIOS = (): boolean => {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !("MSStream" in window);
};
