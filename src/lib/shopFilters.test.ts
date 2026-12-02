import { describe, expect, it } from "vitest";
import type { ShopifyProduct } from "./shopify";
import { availableProductColors, colorFamily, EMPTY_SHOP_FILTERS, filterShopProducts } from "./shopFilters";

function product(title: string, price: number, color: string, available = true, types: string[] = []): ShopifyProduct {
  return { node: { id: title, handle: title, title, description: "", productType: types,
    priceRange: { minVariantPrice: { amount: String(price), currencyCode: "ILS" } }, images: { edges: [] }, options: [],
    variants: { edges: [{ node: { id: title, title: "דגם", price: { amount: String(price), currencyCode: "ILS" }, availableForSale: available, selectedOptions: [{ name: "צבע", value: color }] } }] } } };
}

describe("shop filters", () => {
  it("combines name, available color and price without changing the source", () => {
    const products = [product("תחרה שחורה", 120, "#000000"), product("תחרה יקרה", 250, "#000000"), product("תחרה לבנה", 120, "#ffffff"), product("משי שחור", 100, "#000000")];
    expect(filterShopProducts(products, { ...EMPTY_SHOP_FILTERS, query: "תחרה", color: "שחור", maxPrice: "150" }).map((p) => p.node.title)).toEqual(["תחרה שחורה"]);
    expect(products).toHaveLength(4);
  });
  it("does not offer sold-out colors", () => {
    const soldOut = product("שחורה", 100, "#000000", false);
    expect(availableProductColors(soldOut)).toEqual([]);
    expect(filterShopProducts([soldOut], { ...EMPTY_SHOP_FILTERS, color: "שחור" })).toEqual([]);
  });
  it("uses the visible launch price of 160 rather than the original 200 for a 170 budget", () => {
    const scarf = product("פרימיום", 200, "#ffffff", true, ["מטפחות פרימיום"]);
    expect(filterShopProducts([scarf], { ...EMPTY_SHOP_FILTERS, maxPrice: "170" })).toEqual([scarf]);
    expect(filterShopProducts([scarf], { ...EMPTY_SHOP_FILTERS, maxPrice: "159" })).toEqual([]);
  });
  it("sorts by displayed price and reset restores all items", () => {
    const products = [product("רגילה", 180, "לבן"), product("פרימיום", 200, "שחור", true, ["מטפחות פרימיום"])];
    expect(filterShopProducts(products, { ...EMPTY_SHOP_FILTERS, sort: "price-asc" }).map((p) => p.node.title)).toEqual(["פרימיום", "רגילה"]);
    expect(filterShopProducts(products, EMPTY_SHOP_FILTERS)).toEqual(products);
  });
  it("groups sampled photo colors and preserves named colors", () => {
    expect(colorFamily("#040505")).toBe("שחור");
    expect(colorFamily("#ffffff")).toBe("לבן");
    expect(colorFamily("#0000ff")).toBe("כחול");
    expect(colorFamily("בורדו")).toBe("בורדו");
  });
});