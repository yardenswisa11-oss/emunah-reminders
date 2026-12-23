export const CANONICAL_APP_URL = "https://www.bemunashlema.co.il";

/**
 * Returns the canonical (public) URL for the app, replacing preview/lovable
 * hosts with the real production domain so shared links always point to the
 * live site.
 */
export const getPublicAppUrl = (path = ""): string => {
  const suffix = !path || path === "/"
    ? "/app"
    : path.startsWith("/#")
      ? `/app${path.slice(1)}`
      : path.startsWith("/") ? path : `/${path}`;
  if (typeof window === "undefined") return `${CANONICAL_APP_URL}${suffix}`;
  const host = window.location.hostname;
  const isLovableHost =
    host.endsWith("lovable.app") ||
    host.endsWith("lovableproject.com") ||
    host.endsWith("lovableproject-dev.com") ||
    host.endsWith("lovable.dev") ||
    host === "localhost" ||
    host.startsWith("127.");
  const base = isLovableHost ? CANONICAL_APP_URL : window.location.origin;
  return `${base}${suffix}`;
};

export const shareToWhatsApp = (text: string, url?: string) => {
  const full = url ? `${text}\n\n${url}` : text;
  const wa = `https://wa.me/?text=${encodeURIComponent(full)}`;
  window.open(wa, "_blank", "noopener,noreferrer");
};

export const shareNative = async (text: string, title?: string, url?: string) => {
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return true;
    } catch {
      return false;
    }
  }
  shareToWhatsApp(text, url);
  return true;
};
