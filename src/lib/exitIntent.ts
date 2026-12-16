import { isShopGoogleTagManagerPath } from "@/lib/googleTagManager";

const WHATSAPP_NUMBER = "972539419361";
const EXIT_MESSAGE = "היי, חיפשתי משהו בחנות ולא מצאתי — אשמח לעזרה 💕";
export const EXIT_WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(EXIT_MESSAGE)}`;

/** A shopper must browse this long before the leaving popup may appear. */
export const EXIT_MIN_BROWSE_MS = 8000;
/** Time away from the tab that counts as "almost left" when she comes back. */
export const EXIT_MIN_AWAY_MS = 5000;

// Browsing pages only: never interrupt payment details or the order confirmation.
export const isExitIntentPath = (path: string) =>
  isShopGoogleTagManagerPath(path) && !/^\/(checkout|order)/.test(path);

/** Phones have no "mouse left the window": a quick flick back up after scrolling deep is the signal. */
export const isFastScrollUp = (fromY: number, toY: number, elapsedMs: number, deepestY: number) =>
  elapsedMs > 0 && deepestY >= 600 && fromY - toY >= 150 && (fromY - toY) / elapsedMs >= 2;
