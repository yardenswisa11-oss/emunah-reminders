/**
 * Per-page head tags (title, description, Open Graph, Twitter, canonical).
 * Used from each route's `head()` so link previews and search engines get the
 * right text for that page straight from the server (shop and reminders app each get their own).
 */
export const SITE_CANONICAL_URL = "https://bemunashlema.co.il";
export const DEFAULT_OG_IMAGE = "https://bemunashlema.co.il/shop-preview.jpg";
const SITE_NAME = "באמונה שלמה";

export type SeoInput = {
  title: string;
  description: string;
  path: string;
  image?: string | undefined;
  type?: "website" | "product" | "article";
  noIndex?: boolean;
  jsonLd?: Record<string, unknown> | undefined;
};

/** Structured data is printed inside a script tag, so stored text must never be able to close that tag. */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function seoHead({ title, description, path, image, type = "website", noIndex, jsonLd }: SeoInput) {
  const url = `${SITE_CANONICAL_URL}${path || "/"}`;
  const ogImage = image || DEFAULT_OG_IMAGE;
  const meta: Array<Record<string, string>> = [
    { title },
    { name: "description", content: description },
    { property: "og:type", content: type },
    { property: "og:locale", content: "he_IL" },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:url", content: url },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:image", content: ogImage },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: ogImage },
  ];
  if (ogImage === DEFAULT_OG_IMAGE) {
    meta.push({ property: "og:image:width", content: "1200" }, { property: "og:image:height", content: "630" });
  }
  if (noIndex) meta.push({ name: "robots", content: "noindex, nofollow" });
  const scripts = jsonLd
    ? [{ type: "application/ld+json", children: safeJsonLd({ "@context": "https://schema.org", ...jsonLd }) }]
    : [];
  return { meta, links: [{ rel: "canonical", href: url }], scripts };
}
