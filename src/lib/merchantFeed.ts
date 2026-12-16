// Google Merchant Center product feed (RSS 2.0 + g: namespace).
// Pure builder: the public route passes catalog rows in, so prices follow the
// same display rules as the shop (getDisplayPrice) and can be unit-tested.
import { getDisplayPrice } from "@/lib/promo";

export const FEED_BRAND = "באמונה שלמה";
const SCARF_CATEGORY = "Apparel & Accessories > Clothing Accessories > Scarves & Shawls";
const VOLUMIZER_CATEGORY = "Apparel & Accessories > Clothing Accessories > Hair Accessories";
const VOLUMIZER_TYPE = "נפחים";
const DEFAULT_VARIANT_TITLES = new Set(["", "default", "ברירת מחדל"]);

export type FeedProductRow = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  product_type: string[] | null;
  price: number | string;
  product_images: Array<{ url: string; position: number }>;
  product_variants: Array<{
    title: string;
    stock: number;
    position: number;
    options: Array<{ name: string; value: string }> | null;
  }>;
};

export type FeedItem = {
  id: string;
  groupId: string | null;
  title: string;
  description: string;
  link: string;
  imageLink: string;
  additionalImageLinks: string[];
  availability: "in_stock" | "out_of_stock";
  price: string;
  salePrice: string | null;
  color: string | null;
  googleCategory: string;
  productType: string;
};

function money(amount: number): string {
  return `${amount.toFixed(2)} ILS`;
}

/** Stable short key from a color name, so the Google ID survives product edits that recreate variants. */
function shortHash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

function cleanText(text: string, max: number): string {
  const out = text
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
  return out.length > max ? `${out.slice(0, max - 1).trimEnd()}…` : out;
}

export function variantColor(title: string): string | null {
  const t = title.trim().replace(/^צבע\s+/, "").trim();
  return DEFAULT_VARIANT_TITLES.has(t.toLowerCase()) ? null : t;
}

/** One feed item per color; products that cannot be sold (no photo / no price) are left out. */
export function buildFeedItems(products: readonly FeedProductRow[], siteUrl: string): FeedItem[] {
  const items: FeedItem[] = [];
  for (const p of products) {
    const admin = parseFloat(String(p.price));
    const images = [...p.product_images].sort((a, b) => a.position - b.position).map((i) => i.url);
    const mainImage = images[0];
    if (!mainImage || !Number.isFinite(admin) || admin <= 0 || !p.title.trim() || !p.slug) continue;

    const types = p.product_type ?? [];
    const { now, was } = getDisplayPrice(admin, types);
    const title = cleanText(p.title, 150);
    const description = cleanText(p.description?.trim() || `${title} — ${FEED_BRAND}`, 5000);
    const base = {
      description,
      link: `${siteUrl}/product/${encodeURIComponent(p.slug)}`,
      price: money(was ?? now),
      salePrice: was != null ? money(now) : null,
      googleCategory: types.includes(VOLUMIZER_TYPE) ? VOLUMIZER_CATEGORY : SCARF_CATEGORY,
      productType: types.join(" > "),
    };
    const variants = [...p.product_variants].sort((a, b) => a.position - b.position);

    if (variants.length <= 1) {
      const only = variants[0];
      const color = only ? variantColor(only.title) : null;
      items.push({
        ...base,
        id: p.id,
        groupId: null,
        title,
        imageLink: mainImage,
        additionalImageLinks: images.slice(1, 11),
        // A product without variants is always purchasable in the shop.
        availability: !only || only.stock > 0 ? "in_stock" : "out_of_stock",
        color,
      });
      continue;
    }

    const used = new Set<string>();
    for (const v of variants) {
      const color = variantColor(v.title);
      let id = `${p.id}-${shortHash(color ?? "default")}`;
      for (let n = 2; used.has(id); n++) id = `${p.id}-${shortHash(`${color ?? "default"}#${n}`)}`;
      used.add(id);
      const index = Number(v.options?.find((o) => o.name === "_image")?.value);
      const linked = Number.isInteger(index) ? images[index] : undefined;
      const imageLink = linked ?? mainImage;
      items.push({
        ...base,
        id,
        groupId: p.id,
        title: color ? cleanText(`${title} – ${color}`, 150) : title,
        imageLink,
        additionalImageLinks: images.filter((u) => u !== imageLink).slice(0, 10),
        availability: v.stock > 0 ? "in_stock" : "out_of_stock",
        color,
      });
    }
  }
  return items;
}

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function renderFeedXml(items: readonly FeedItem[], siteUrl: string): string {
  const tag = (name: string, value: string | null) => (value ? `      <${name}>${esc(value)}</${name}>\n` : "");
  const body = items
    .map(
      (i) =>
        "    <item>\n" +
        tag("g:id", i.id) +
        tag("g:item_group_id", i.groupId) +
        tag("g:title", i.title) +
        tag("g:description", i.description) +
        tag("g:link", i.link) +
        tag("g:image_link", i.imageLink) +
        i.additionalImageLinks.map((u) => tag("g:additional_image_link", u)).join("") +
        tag("g:availability", i.availability) +
        tag("g:price", i.price) +
        tag("g:sale_price", i.salePrice) +
        tag("g:brand", FEED_BRAND) +
        tag("g:identifier_exists", "no") +
        tag("g:condition", "new") +
        tag("g:color", i.color) +
        tag("g:gender", "female") +
        tag("g:age_group", "adult") +
        tag("g:size", "מידה אחת") +
        tag("g:google_product_category", i.googleCategory) +
        tag("g:product_type", i.productType) +
        "    </item>\n",
    )
    .join("");
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n  <channel>\n` +
    `    <title>${esc(FEED_BRAND)} — חנות מטפחות</title>\n` +
    `    <link>${esc(`${siteUrl}/shop`)}</link>\n` +
    `    <description>קטלוג המוצרים של חנות ${esc(FEED_BRAND)}</description>\n` +
    body +
    `  </channel>\n</rss>\n`
  );
}
