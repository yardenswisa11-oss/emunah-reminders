// שומר את מקור ההגעה של הגולשת בכניסה הראשונה (?src=, ?utm_source= או האתר המפנה),
// כדי לצרף אותו להרשמה.
const KEY = "traffic_source_v1";

const clean = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9\u0590-\u05ff._\-/]/g, "").slice(0, 60);

export const captureTrafficSource = () => {
  try {
    const params = new URLSearchParams(window.location.search);
    const explicit = params.get("src") || params.get("utm_source") || params.get("ref");
    const campaign = params.get("utm_campaign");
    let source = explicit ? clean(explicit) : "";
    if (source && campaign) source += `/${clean(campaign)}`;

    if (!source && !localStorage.getItem(KEY) && document.referrer) {
      try {
        const host = new URL(document.referrer).hostname.replace(/^www\./, "");
        if (host && host !== window.location.hostname.replace(/^www\./, "")) source = `referrer:${host}`;
      } catch {
        /* ignore */
      }
    }

    // קישור מסומן תמיד גובר; אחרת שומרים רק את המקור הראשון
    if (source && (explicit || !localStorage.getItem(KEY))) {
      localStorage.setItem(KEY, source);
    }
  } catch {
    /* ignore */
  }
};

export const getTrafficSource = (): string => {
  try {
    return localStorage.getItem(KEY) || "direct";
  } catch {
    return "direct";
  }
};
