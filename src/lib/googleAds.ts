import { canTrack, readChoice } from "@/lib/consent";
import { isShopGoogleTagManagerPath } from "@/lib/googleTagManager";

export const GOOGLE_ADS_ADD_TO_CART = "AW-18582291405/XeYYCIHA8tUdEM2H3ZxF";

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