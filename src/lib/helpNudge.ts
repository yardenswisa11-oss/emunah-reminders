import { isExitIntentPath } from "@/lib/exitIntent";

const WHATSAPP_NUMBER = "972539419361";
const HELP_MESSAGE = "היי, אשמח לעזרה בבחירת מטפחת שתתאים לי 💕";
export const HELP_WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(HELP_MESSAGE)}`;

/** Active browsing time before the help bubble may appear. */
export const HELP_NUDGE_ACTIVE_MS = 40_000;
/** Phones: two uninterrupted visible minutes without interaction. */
export const HELP_NUDGE_MOBILE_IDLE_MS = 120_000;
/** Without a scroll, tap or key press for this long, the time stops counting. */
export const HELP_NUDGE_IDLE_MS = 30_000;
export const HELP_NUDGE_EVENT = "whatsapp_help_click";

// Browsing pages only: never on checkout or the order confirmation.
export const isHelpNudgePath = isExitIntentPath;

/** A second counts as active browsing only while the tab is visible and she recently interacted. */
export const countsAsActive = (hidden: boolean, msSinceActivity: number) =>
  !hidden && msSinceActivity <= HELP_NUDGE_IDLE_MS;
