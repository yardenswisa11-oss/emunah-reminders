import { canTrack, readChoice } from "@/lib/consent";
import { isShopGoogleTagManagerPath } from "@/lib/googleTagManager";

export const GOOGLE_ADS_ADD_TO_CART = "AW-18582291405/XeYYCIHA8tUdEM2H3ZxF";
export const GOOGLE_ADS_ORDER_COMPLETED = "AW-18582291405/I1jCCMTg6dUdEM2H3ZxF";
const handledOrders = new Set<string>();
const whatsappCheckoutOrders = new Set<string>();
const WHATSAPP_CHECKOUT_STORAGE_KEY = "google_ads_whatsapp_checkout_sent";

/** Called only with the place-order response, never from a receipt-page effect. */
export async function trackGoogleAdsOrderCompleted(result: unknown): Promise<void> {
  if (!result || typeof result !== "object" || !("ok" in result) || result.ok !== true || !("order_number" in result)) return;
  // A retry acknowledgement is not a new completed save; only the original
  // completed creation response reports the outcome.
  if ("duplicate" in result && result.duplicate === true) return;
  const number = result.order_number;
  if (typeof number !== "string" && typeof number !== "number") return;
  const transactionId = String(number).trim();
  if (!transactionId || (typeof number === "number" && (!Number.isFinite(number) || number <= 0))) return;
  if (typeof window === "undefined" || !isShopGoogleTagManagerPath(window.location.pathname) || handledOrders.has(transactionId)) return;
  // Claim before the asynchronous permission check, including blocked outcomes:
  // repeated responses cannot race or replay later after consent changes.
  handledOrders.add(transactionId);
  try {
    if (readChoice("advertising") === "denied") return;
    if (!(await canTrack("advertising")) || readChoice("advertising") === "denied") return;
    window.gtag?.("event", "conversion", {
      send_to: GOOGLE_ADS_ORDER_COMPLETED,
      value: 1.0,
      currency: "ILS",
      transaction_id: transactionId,
    });
  } catch {
    // Tracking must never interrupt the saved order or its confirmation.
  }
}

/**
 * Reports the WhatsApp checkout step with the server's real order total.
 * The order number prevents the saved-order response and the later button click
 * from counting the same order twice, including after a receipt-page reload.
 */
export async function trackGoogleAdsWhatsAppCheckout(orderNumber: string | number, totalAmount: number): Promise<void> {
  if (typeof window === "undefined" || !isShopGoogleTagManagerPath(window.location.pathname)) return;
  if (typeof orderNumber === "number" && (!Number.isFinite(orderNumber) || orderNumber <= 0)) return;
  const transactionId = String(orderNumber).trim();
  if (!transactionId || !Number.isFinite(totalAmount) || totalAmount < 0 || typeof window.gtag !== "function") return;

  let previous: string[] = [];
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(WHATSAPP_CHECKOUT_STORAGE_KEY) ?? "[]");
    if (Array.isArray(stored)) previous = stored.filter((value): value is string => typeof value === "string");
  } catch { /* ignore unavailable session storage */ }
  if (whatsappCheckoutOrders.has(transactionId) || previous.includes(transactionId)) return;

  // Claim before the asynchronous permission check so a click and a response
  // cannot race into two events. A refused order is never replayed later.
  whatsappCheckoutOrders.add(transactionId);
  try {
    sessionStorage.setItem(WHATSAPP_CHECKOUT_STORAGE_KEY, JSON.stringify([...previous, transactionId].slice(-50)));
  } catch { /* ignore unavailable session storage */ }
  try {
    if (readChoice("advertising") === "denied") return;
    if (!(await canTrack("advertising")) || readChoice("advertising") === "denied") return;
    window.gtag?.("event", "begin_checkout_whatsapp", {
      value: totalAmount,
      currency: "ILS",
    });
  } catch {
    // Tracking must never interrupt the order or the WhatsApp handoff.
  }
}

/** Uses the AW destination already installed by GTM; never installs another tag. */
export async function trackGoogleAdsAddToCart(): Promise<void> {
  if (typeof window === "undefined" || !isShopGoogleTagManagerPath(window.location.pathname)) return;
  if (readChoice("advertising") === "denied") return;
  if (!(await canTrack("advertising")) || readChoice("advertising") === "denied") return;
  window.gtag?.("event", "conversion", {
    send_to: GOOGLE_ADS_ADD_TO_CART,
    value: 1.0,
    currency: "ILS",
  });
}