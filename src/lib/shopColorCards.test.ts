import { describe, expect, it } from "vitest";
import { bestsellerColorCards, colorCardDetails, initialProductVariant, mobileCardVariant, shopColorCards } from "./shopColorCards";
import type { ShopifyProduct } from "./shopify";

const product: ShopifyProduct = { node: {
  id: "hodaya", handle: "hodaya", title: "הודיה", description: "", productType: ["מטפחות פרימיום"], options: [],
  priceRange: { minVariantPrice: { amount: "200", currencyCode: "ILS" } },
  images: { edges: Array.from({ length: 6 }, (_, i) => ({ node: { url: `/color-${i}.jpg`, altText: null } })) },
  variants: { edges: Array.from({ length: 6 }, (_, i) => ({ node: {
    id: `color-${i}`, title: `צבע ${i}`, availableForSale: i !== 5,
    price: { amount: "200", currencyCode: "ILS" }, selectedOptions: [{ name: "_image", value: String(i) }],
  } })) },
} };

describe("display-only scarf color cards", () => {
  it("always assigns a specific photographed available color to a generic card on every device", () => {
    const edited = structuredClone(product);
    edited.node.variants.edges[0]!.node.availableForSale = false;
    expect(mobileCardVariant(edited)?.id).toBe("color-1");
    expect(colorCardDetails(edited, mobileCardVariant(edited)?.id)).toMatchObject({
      title: "הודיה · צבע 1", image: { url: "/color-1.jpg" }, href: "/product/hodaya?variant=color-1",
    });
    expect(mobileCardVariant({ node: { ...product.node, variants: { edges: [] } } })).toBeUndefined();
  });
  it("shows only purchased colors in sales rank, not all six colors of a model", () => {
    const before = JSON.stringify(product);
    const cards = bestsellerColorCards([product], [
      { product_id: "hodaya", variant_id: "color-3", sold: 5 },
      { product_id: "hodaya", variant_id: "color-1", sold: 2 },
    ]);
    expect(cards.map((card) => card.variantId)).toEqual(["color-3", "color-1"]);
    expect(colorCardDetails(product, cards[0]?.variantId).href).toBe("/product/hodaya?variant=color-3");
    expect(JSON.stringify(product)).toBe(before);
    expect(shopColorCards([product])).toHaveLength(6);
  });
  it("does not substitute another color for missing, removed or unpurchased variants", () => {
    const partial = { node: { ...product.node, images: { edges: product.node.images.edges.slice(0, 2) } } };
    expect(bestsellerColorCards([partial], [
      { product_id: "hodaya", variant_id: "color-4", sold: 4 },
      { product_id: "hodaya", variant_id: "removed", sold: 3 },
      { product_id: "missing", variant_id: "color-0", sold: 2 },
      { product_id: "hodaya", variant_id: "color-0", sold: 0 },
      { product_id: "hodaya", variant_id: "color-1", sold: 1 },
      { product_id: "hodaya", variant_id: "color-1", sold: 1 },
    ]).map((card) => card.variantId)).toEqual(["color-1"]);
    expect(bestsellerColorCards([product], [])).toEqual([]);
  });
  it("alternates models before showing their next color without changing products", () => {
    const second = { node: { ...product.node, id: "shafa", handle: "shafa", title: "שפע" } };
    const third = { node: { ...product.node, id: "third", images: { edges: product.node.images.edges.slice(0, 2) } } };
    const products = [product, second, third];
    const before = JSON.stringify(products);
    const cards = shopColorCards(products);
    expect(cards.map((card) => card.product.node.id)).toEqual([
      "hodaya", "shafa", "third", "hodaya", "shafa", "third",
      "hodaya", "shafa", "hodaya", "shafa", "hodaya", "shafa", "hodaya", "shafa",
    ]);
    expect(cards.filter((card) => card.product === product).map((card) => card.variantId))
      .toEqual(product.node.variants.edges.map(({ node }) => node.id));
    expect(new Set(cards.map((card) => card.key)).size).toBe(14);
    expect(shopColorCards(products)).toEqual(cards);
    expect(JSON.stringify(products)).toBe(before);
  });
  it("handles empty lists and non-scarf cards alongside split colors", () => {
    const volume = { node: { ...product.node, id: "volume", productType: ["נפחים"] } };
    expect(shopColorCards([])).toEqual([]);
    expect(shopColorCards([product, volume]).slice(0, 3).map((card) => card.key))
      .toEqual(["hodaya:color-0", "volume", "hodaya:color-1"]);
  });
  it("shows six cards for six colors, retaining the original product and stock including sold-out colors", () => {
    const before = JSON.stringify(product);
    const cards = shopColorCards([product]);
    expect(cards).toHaveLength(6);
    expect(new Set(cards.map((card) => card.key)).size).toBe(6);
    cards.forEach((card) => expect(card.product).toBe(product));
    expect(JSON.stringify(product)).toBe(before);
    expect(colorCardDetails(product, cards[5]?.variantId).variant?.availableForSale).toBe(false);
  });
  it("matches each color name, linked photo and existing product destination", () => {
    shopColorCards([product]).forEach((card, i) => {
      const details = colorCardDetails(card.product, card.variantId);
      expect(details.title).toBe(`הודיה · צבע ${i}`);
      expect(details.image?.url).toBe(`/color-${i}.jpg`);
      expect(details.href).toBe(`/product/hodaya?variant=color-${i}`);
      expect(details.variant?.price.amount).toBe("200");
    });
  });
  it("does not show another color's photo when the color has no matching photo", () => {
    const unlinked = { node: { ...product.node, variants: { edges: product.node.variants.edges.map(({ node }) => ({ node: { ...node, selectedOptions: [] } })) } } };
    expect(colorCardDetails(unlinked, "color-2").image).toBeUndefined();
  });
  it("keeps non-scarf products as one unchanged card", () => {
    const volume = { node: { ...product.node, productType: ["נפחים"] } };
    expect(shopColorCards([volume])).toEqual([{ key: "hodaya", product: volume }]);
    expect(colorCardDetails(volume).href).toBe("/product/hodaya");
  });
  it("omits colors without photos from split cards but retains them inside the product", () => {
    const partial = { node: { ...product.node, images: { edges: product.node.images.edges.slice(0, 2) } } };
    const before = JSON.stringify(partial);
    expect(shopColorCards([partial]).map((card) => card.variantId)).toEqual(["color-0", "color-1"]);
    expect(partial.node.variants.edges).toHaveLength(6);
    expect(initialProductVariant(partial.node, "color-4")).toBe("color-4");
    expect(JSON.stringify(partial)).toBe(before);
  });
  it("shows no split cards when none of the colors has a matching photo", () => {
    const missing = { node: { ...product.node, images: { edges: [] } } };
    expect(shopColorCards([missing])).toEqual([]);
    expect(missing.node.variants.edges).toHaveLength(6);
  });
  it("selects only a variant belonging to the product, falling back safely for old or invalid links", () => {
    expect(initialProductVariant(product.node, "color-4")).toBe("color-4");
    expect(initialProductVariant(product.node, "other-product-color")).toBe("color-0");
    expect(initialProductVariant(product.node, null)).toBe("color-0");
  });
});