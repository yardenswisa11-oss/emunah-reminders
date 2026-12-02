import type { ShopifyProduct } from "./shopify";
import { getDisplayPrice } from "./promo";

export type ShopSort = "featured" | "price-asc" | "price-desc" | "name";
export type ShopFilters = { query: string; maxPrice: string; sort: ShopSort };
export const EMPTY_SHOP_FILTERS: ShopFilters = { query: "", maxPrice: "", sort: "featured" };

export function displayedProductPrice(product: ShopifyProduct): number {
  return getDisplayPrice(Number(product.node.priceRange.minVariantPrice.amount), product.node.productType).now;
}

export function filterShopProducts(products: ShopifyProduct[], filters: ShopFilters): ShopifyProduct[] {
  const query = filters.query.trim().toLocaleLowerCase("he");
  const ceiling = filters.maxPrice.trim() === "" ? Infinity : Number(filters.maxPrice);
  const result = products.filter((p) => {
    const text = [p.node.title, p.node.description, ...(p.node.productType ?? []), ...p.node.variants.edges.map((v) => v.node.title)].join(" ").toLocaleLowerCase("he");
    return (!query || text.includes(query)) &&
      (!Number.isFinite(ceiling) || displayedProductPrice(p) <= ceiling);
  });
  if (filters.sort === "price-asc") result.sort((a, b) => displayedProductPrice(a) - displayedProductPrice(b));
  if (filters.sort === "price-desc") result.sort((a, b) => displayedProductPrice(b) - displayedProductPrice(a));
  if (filters.sort === "name") result.sort((a, b) => a.node.title.localeCompare(b.node.title, "he"));
  return result;
}
