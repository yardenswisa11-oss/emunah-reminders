import { useEffect, useState } from "react";

/** Class set on <html> before first paint when the visitor uses Samsung Internet. */
export const SAMSUNG_INTERNET_CLASS = "samsung-internet";

/** Runs in <head> so the night-mode-safe palette applies before anything is drawn. */
export const SAMSUNG_INTERNET_DETECT_SCRIPT = `if(/SamsungBrowser/i.test(navigator.userAgent))document.documentElement.classList.add("${SAMSUNG_INTERNET_CLASS}");`;

/** True (after hydration) when the visitor uses Samsung Internet. */
export function useSamsungInternet(): boolean {
  const [samsung, setSamsung] = useState(false);
  useEffect(() => {
    setSamsung(document.documentElement.classList.contains(SAMSUNG_INTERNET_CLASS));
  }, []);
  return samsung;
}
