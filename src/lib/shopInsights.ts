// NXTPRO visitor insights (page/click counts + screen recordings). The provider's script is remote
// and can change, so everything it may see is decided here: real shop domain only, analytics
// consent only, and recordings only on browse pages. Typed input is masked by the provider.
import { canTrack, onConsentChange } from "@/lib/consent";

export const SHOP_INSIGHTS_SCRIPT_URL =
  "https://raoeljyufiwimayjalvs.supabase.co/functions/v1/tracking-script?websiteId=c3e52da2-2755-4cc6-bfe2-ed4b9e9a75df";
export const SHOP_INSIGHTS_SCRIPT_ID = "shop-visitor-insights";
/** The recorder skips every element carrying this class, and everything inside it. */
export const SHOP_INSIGHTS_BLOCK_CLASS = "nxtpro-block";
const SHOP_HOST = "bemunashlema.co.il";

// Browse pages only. Checkout, order confirmation, gift cards, club, sign-in, the reminders app
// and admin show or collect personal details and are never recorded.
const RECORDED_PATHS = [
  /^\/shop(\/[^/]+)?\/?$/, /^\/product\/[^/]+\/?$/, /^\/wishlist\/?$/, /^\/about\/?$/, /^\/daily\/?$/,
  /^\/giving\/?$/, /^\/returns\/?$/, /^\/terms\/?$/, /^\/privacy\/?$/, /^\/accessibility\/?$/,
];
export const isRecordedShopPath = (path: string) => RECORDED_PATHS.some((r) => r.test(path));

export const isShopInsightsHost = (hostname: string) =>
  hostname.toLowerCase().replace(/^www\./, "") === SHOP_HOST;

type InsightsTracker = { startRecording?: () => void; stopRecording?: () => void };
declare global {
  interface Window {
    NXTPROTrack?: InsightsTracker;
    __NXTPRO_AB_REVERT__?: () => void;
  }
}

let consented = false;
let scriptReady = false;
let recording = false;

function call(action: (() => void) | undefined) {
  try {
    action?.();
  } catch {
    // The provider's code must never break a shop page.
  }
}

/**
 * Runs synchronously on every route change, before the recorder sees the new page: private pages
 * are blocked from the recording and the recording is stopped; browse pages start a fresh one.
 */
export function shieldShopInsights(path: string) {
  const open = consented && isRecordedShopPath(path);
  document.body.classList.toggle(SHOP_INSIGHTS_BLOCK_CLASS, !open);
  const tracker = window.NXTPROTrack;
  if (!open) {
    if (recording) call(() => tracker?.stopRecording?.());
    recording = false;
  } else if (!recording && scriptReady) {
    // A recording that began on a blocked page holds an empty snapshot; restart it.
    call(() => tracker?.stopRecording?.());
    call(() => tracker?.startRecording?.());
    recording = true;
  }
}

/** Loads the provider script once, only for a consenting visitor on a recorded page of the real shop. */
export async function syncShopInsights(
  path: () => string,
  hostname: string = window.location.hostname,
): Promise<boolean> {
  consented = isShopInsightsHost(hostname) && (await canTrack("analytics"));
  shieldShopInsights(path());
  if (!consented || !isRecordedShopPath(path()) || document.getElementById(SHOP_INSIGHTS_SCRIPT_ID)) return false;

  const script = document.createElement("script");
  script.id = SHOP_INSIGHTS_SCRIPT_ID;
  script.async = true;
  script.crossOrigin = "anonymous";
  script.src = SHOP_INSIGHTS_SCRIPT_URL;
  script.onload = () => {
    // The provider can also rewrite page text and styling (A/B tests); the shop keeps that off.
    call(window.__NXTPRO_AB_REVERT__);
    scriptReady = true;
    recording = true; // the script starts recording by itself once the page is idle
    shieldShopInsights(path());
  };
  document.head.appendChild(script);
  return true;
}

export const onShopInsightsConsentChange = onConsentChange;

/** Test hook: forget what earlier tests loaded. */
export function resetShopInsightsForTest() {
  consented = false;
  scriptReady = false;
  recording = false;
}
