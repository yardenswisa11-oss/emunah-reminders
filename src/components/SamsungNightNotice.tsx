import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import { useSamsungInternet } from "@/hooks/useSamsungInternet";

const DISMISSED_KEY = "samsung-night-notice-dismissed";

/** Small dismissible hint, shown only while Samsung Internet's night mode repaints the site. */
export default function SamsungNightNotice() {
  const night = useSamsungInternet();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem(DISMISSED_KEY) === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  const close = useCallback(() => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // Private browsing: the notice simply returns on the next page load.
    }
  }, []);

  useEffect(() => {
    if (!night || dismissed) return;
    const timer = window.setTimeout(close, 8_000);
    return () => window.clearTimeout(timer);
  }, [night, dismissed, close]);

  if (!night || dismissed) return null;

  return (
    <div
      dir="rtl"
      role="status"
      className="fixed bottom-20 left-20 right-3 z-40 flex sm:left-auto sm:right-6 sm:max-w-sm items-center gap-2 rounded-full border border-gold/70 bg-black px-4 py-2 text-xs text-warm-white shadow-lg"
    >
      <span className="min-w-0 flex-1 leading-snug">
        מצב לילה מופעל בטלפון הנייד שלך — לתצוגה מיטבית של האתר, מומלץ לעבור למצב יום בהגדרות הטלפון.
      </span>
      <button
        type="button"
        onClick={close}
        aria-label="סגירת ההודעה"
        className="shrink-0 rounded-full p-1 text-gold-bright"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
