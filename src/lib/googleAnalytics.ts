import { canTrack, readChoice } from "@/lib/consent";
import { isShopGoogleTagManagerPath } from "@/lib/googleTagManager";

/** The shop's Google Analytics property, already loaded by the shop Google tag. */
export const GOOGLE_ANALYTICS_ID = "G-NTP6DYTDDD";

export interface AnalyticsCartItem {
  id: string;
  name: string;
  variant?: string;
  unitPrice: number;
  quantity: number;
}

/**
 * Reports one add_to_cart to Google Analytics only. Called from the cart store's
 * successful-addition branch, so every button that adds to the cart is covered once.
 */
export async function trackGoogleAnalyticsAddToCart(item: AnalyticsCartItem): Promise<void> {
  if (typeof window === "undefined" || !isShopGoogleTagManagerPath(window.location.pathname)) return;
  if (readChoice("analytics") === "denied") return;
  if (!(await canTrack("analytics")) || readChoice("analytics") === "denied") return;
  const price = Math.round(item.unitPrice * 100) / 100;
  window.gtag?.("event", "add_to_cart", {
    // Analytics only: the Google Ads destination gets its own conversion event.
    send_to: GOOGLE_ANALYTICS_ID,
    currency: "ILS",
    value: Math.round(price * item.quantity * 100) / 100,
    items: [
      {
        item_id: item.id,
        item_name: item.name,
        ...(item.variant ? { item_variant: item.variant } : {}),
        price,
        quantity: item.quantity,
      },
    ],
  });
}
