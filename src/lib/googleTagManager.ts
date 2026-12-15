import { isShopPath } from "@/lib/metaPixel";

export const SHOP_GOOGLE_TAG_MANAGER_ID = "GTM-KVRXJDD5";
const SCRIPT_ID = "shop-google-tag-manager";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

// Category pages live below /shop; the shared shop matcher covers the other public store pages.
export const isShopGoogleTagManagerPath = (path: string) =>
  isShopPath(path) || /^\/shop\/.+/.test(path);

/** Loads the shop container once. Consent Mode defaults run earlier in the root head. */
export function loadShopGoogleTagManager(path: string): boolean {
  if (!isShopGoogleTagManagerPath(path) || document.getElementById(SCRIPT_ID))
    return false;

  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params -- Google's snippet requires an Arguments object.
      window.dataLayer?.push(arguments);
    };
  }
  window.gtag("js", new Date());

  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.setAttribute("async", "");
  script.src = `https://www.googletagmanager.com/gtm.js?id=${SHOP_GOOGLE_TAG_MANAGER_ID}`;
  document.head.appendChild(script);
  return true;
}
