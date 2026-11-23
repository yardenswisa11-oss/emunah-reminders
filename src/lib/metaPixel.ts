// Meta (Facebook/Instagram) Pixel. Shop pages only. No banner (owner's choice): canTrack("advertising")
// is false in consent regions (EU/EEA, UK, CH, Canada, unknown) and with Global Privacy Control, so the
// pixel never loads there; elsewhere it runs.
import { canTrack, onConsentChange, readChoice } from "@/lib/consent";

export const META_PIXEL_ID = "693522684966854";

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[];
  push?: unknown;
  loaded?: boolean;
  version?: string;
};
declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

// Shop pages only — the reminders app, sign-in, admin and card-decrypt pages are never tracked.
const SHOP_PATHS = [
  /^\/shop\/?$/, /^\/product\//, /^\/checkout\/?$/, /^\/order-success\/?$/, /^\/gift-card\/?$/,
  /^\/club\/?$/, /^\/wishlist\/?$/, /^\/about\/?$/, /^\/daily\/?$/, /^\/giveaway\/?$/, /^\/giving\/?$/, /^\/win\/?$/,
  /^\/returns\/?$/, /^\/terms\/?$/, /^\/privacy\/?$/, /^\/accessibility\/?$/,
];
export const isShopPath = (path: string) => SHOP_PATHS.some((r) => r.test(path));

let initialized = false;
let revoked = false;

function fbq(...args: unknown[]) {
  const f = window.fbq;
  if (!f) return;
  if (f.callMethod) f.callMethod.apply(f, args);
  else f.queue?.push(args);
}

function loadPixel() {
  if (initialized) return;
  initialized = true;
  if (!window.fbq) {
    // Official Meta base snippet (without its automatic PageView — routes send that).
    /* eslint-disable */
    (function (f: any, b: Document, e: string, v: string) {
      if (f.fbq) return;
      const n: any = (f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      });
      if (!f._fbq) f._fbq = n;
      n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
      const t = b.createElement(e) as HTMLScriptElement;
      t.async = true; t.src = v;
      const s = b.getElementsByTagName(e)[0];
      s.parentNode!.insertBefore(t, s);
    })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    /* eslint-enable */
  }
  // No automatic button/form events — only the events below, so nothing is counted twice.
  fbq("set", "autoConfig", false, META_PIXEL_ID);
  fbq("init", META_PIXEL_ID, {}, { agent: "lovable" });
}

async function allowed(): Promise<boolean> {
  if (!isShopPath(location.pathname)) return false;
  return canTrack("advertising");
}

/** Sends one standard event when permitted. eventID lets Meta drop duplicates. */
export function metaTrack(event: string, params?: Record<string, unknown>, eventID?: string) {
  void allowed().then((ok) => {
    if (!ok) return;
    loadPixel();
    if (revoked) { fbq("consent", "grant"); revoked = false; }
    if (eventID) fbq("track", event, params ?? {}, { eventID });
    else fbq("track", event, params ?? {});
  });
}

let lastPageView = "";
export function metaPageView(path: string) {
  if (path === lastPageView) return; // same page re-rendered — not a new visit
  lastPageView = path;
  metaTrack("PageView");
}

// Withdrawal stops hits immediately; a later acceptance resumes new events only.
if (typeof window !== "undefined") {
  onConsentChange(() => {
    if (readChoice("advertising") === "denied") {
      if (initialized && !revoked) { fbq("consent", "revoke"); revoked = true; }
    } else if (readChoice("advertising") === "granted" && revoked) {
      fbq("consent", "grant");
      revoked = false;
    }
  });
}

const PURCHASES_KEY = "meta_purchases_sent";
/** Purchase is sent once per order, even after refresh or a second tab. */
export function metaPurchase(orderNumber: string | number, value: number, numItems: number) {
  const id = `order-${orderNumber}`;
  let sent: string[] = [];
  try { sent = JSON.parse(localStorage.getItem(PURCHASES_KEY) || "[]"); } catch { /* ignore */ }
  if (sent.includes(id)) return;
  try { localStorage.setItem(PURCHASES_KEY, JSON.stringify([...sent, id].slice(-50))); } catch { /* ignore */ }
  metaTrack("Purchase", { value: Math.round(value * 100) / 100, currency: "ILS", num_items: numItems }, id);
}
