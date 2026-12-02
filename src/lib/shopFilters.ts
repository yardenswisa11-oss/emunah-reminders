import type { ShopifyProduct } from "./shopify";
import { getDisplayPrice } from "./promo";

export type ShopSort = "featured" | "price-asc" | "price-desc" | "name";
export type ShopFilters = { query: string; color: string; maxPrice: string; sort: ShopSort };
export const EMPTY_SHOP_FILTERS: ShopFilters = { query: "", color: "all", maxPrice: "", sort: "featured" };

/** Sampled photo colors are grouped into familiar color names, not hundreds of hex codes. */
export function colorFamily(value: string): string {
  const normalized = value.trim().toLowerCase();
  if (!/^#[\da-f]{6}$/i.test(normalized)) return value.trim();
  const r = parseInt(normalized.slice(1, 3), 16) / 255;
  const g = parseInt(normalized.slice(3, 5), 16) / 255;
  const b = parseInt(normalized.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const delta = max - min;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  if (lightness < 0.14) return "שחור";
  if (lightness > 0.9 && saturation < 0.25) return "לבן";
  if (saturation < 0.12) return "אפור";
  let hue = delta === 0 ? 0 : max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  hue = (hue * 60 + 360) % 360;
  if (hue >= 20 && hue < 65 && lightness > 0.72) return "קרם / בז׳";
  if (hue >= 15 && hue < 65 && lightness < 0.42) return "חום";
  if (hue < 15 || hue >= 345) return lightness > 0.65 ? "ורוד" : "אדום";
  if (hue < 40) return "כתום";
  if (hue < 65) return "זהב / צהוב";
  if (hue < 165) return "ירוק";
  if (hue < 195) return "טורקיז";
  if (hue < 260) return "כחול";
  if (hue < 290) return "סגול";
  return "ורוד";
}

export function availableProductColors(product: ShopifyProduct): string[] {
  return [...new Set(product.node.variants.edges.flatMap(({ node }) =>
    node.availableForSale ? node.selectedOptions
      .filter((o) => ["צבע", "color", "colour"].includes(o.name.toLowerCase()) && o.value.trim())
      .map((o) => colorFamily(o.value)) : []
  ))];
}

export function displayedProductPrice(product: ShopifyProduct): number {
  return getDisplayPrice(Number(product.node.priceRange.minVariantPrice.amount), product.node.productType).now;
}

export function filterShopProducts(products: ShopifyProduct[], filters: ShopFilters): ShopifyProduct[] {
  const query = filters.query.trim().toLocaleLowerCase("he");
  const ceiling = filters.maxPrice.trim() === "" ? Infinity : Number(filters.maxPrice);
  const result = products.filter((p) => {
    const text = [p.node.title, p.node.description, ...(p.node.productType ?? []), ...p.node.variants.edges.map((v) => v.node.title)].join(" ").toLocaleLowerCase("he");
    return (!query || text.includes(query)) &&
      (filters.color === "all" || availableProductColors(p).includes(filters.color)) &&
      (!Number.isFinite(ceiling) || displayedProductPrice(p) <= ceiling);
  });
  if (filters.sort === "price-asc") result.sort((a, b) => displayedProductPrice(a) - displayedProductPrice(b));
  if (filters.sort === "price-desc") result.sort((a, b) => displayedProductPrice(b) - displayedProductPrice(a));
  if (filters.sort === "name") result.sort((a, b) => a.node.title.localeCompare(b.node.title, "he"));
  return result;
}