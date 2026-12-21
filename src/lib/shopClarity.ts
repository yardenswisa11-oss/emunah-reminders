// Microsoft Clarity (session and heatmap recording). Shop pages only, and only where analytics
// consent allows it: canTrack("analytics") is false in consent regions (EU/EEA, UK, CH, Canada,
// unknown) and with Global Privacy Control, so the tag never loads there.
import { canTrack, onConsentChange, readChoice } from "@/lib/consent";
import { isShopGoogleTagManagerPath } from "@/lib/googleTagManager";

export const SHOP_CLARITY_ID = "zwekfc15ip";
const SCRIPT_ID = "shop-microsoft-clarity";

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[] };

declare global {
  interface Window {
    clarity?: ClarityFn;
  }
}

// The same public store pages the shop's other tags use; app, sign-in, admin and card pages stay clean.
export const isShopClarityPath = (path: string) => isShopGoogleTagManagerPath(path);

/** Adds the Clarity tag once. Callers check consent first. */
export function loadShopClarity(path: string): boolean {
  if (!isShopClarityPath(path) || document.getElementById(SCRIPT_ID)) return false;

  window.clarity ??= Object.assign(
    function clarity() {
      // eslint-disable-next-line prefer-rest-params -- Clarity's snippet requires an Arguments object.
      window.clarity?.q?.push(arguments);
    },
    { q: [] as unknown[] },
  );

  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.setAttribute("async", "");
  script.src = `https://www.clarity.ms/tag/${SHOP_CLARITY_ID}`;
  document.head.appendChild(script);
  return true;
}

/** Loads Clarity on a public shop page once analytics consent allows it. */
export async function syncShopClarity(path: string): Promise<boolean> {
  if (!isShopClarityPath(path)) return false;
  if (!(await canTrack("analytics"))) return false;
  return loadShopClarity(path);
}

// A later refusal stops the recording immediately.
if (typeof window !== "undefined") {
  onConsentChange(() => {
    if (readChoice("analytics") === "denied") window.clarity?.("stop");
  });
}
