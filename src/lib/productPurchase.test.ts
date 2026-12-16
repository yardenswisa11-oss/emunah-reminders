import { describe, expect, it, beforeEach, vi } from "vitest";
import type { ShopifyProduct } from "./shopify";
import { prepareProductPurchase } from "./productPurchase";
import { trackAffiliateAddToCart } from "@/lib/affiliate";
import { useQuickPurchaseStore } from "@/stores/quickPurchaseStore";
import { useCartStore } from "@/stores/cartStore";

vi.mock("@/lib/metaPixel", () => ({ metaTrack: vi.fn() }));
vi.mock("@/lib/affiliate", () => ({ trackAffiliateAddToCart: vi.fn() }));

const product: ShopifyProduct = { node: {
  id: "scarf", title: "מטפחת", description: "", handle: "scarf", options: [],
  images: { edges: [] }, priceRange: { minVariantPrice: { amount: "100", currencyCode: "ILS" } },
  variants: { edges: [
    { node: { id: "red", title: "אדום", availableForSale: true, price: { amount: "100", currencyCode: "ILS" }, selectedOptions: [{ name: "צבע", value: "#ff0000" }] } },
    { node: { id: "blue", title: "כחול", availableForSale: false, price: { amount: "100", currencyCode: "ILS" }, selectedOptions: [] } },
  ] },
} };

describe("explicit color selection", () => {
  it("does not add a default color before the shopper chooses", () => {
    expect(prepareProductPurchase(product, null, 1)).toBeNull();
  });
  it("keeps the chosen color in the purchase", () => {
    expect(prepareProductPurchase(product, "red", 1)).toMatchObject({ variantId: "red", variantTitle: "אדום", selectedOptions: [{ name: "צבע", value: "#ff0000" }] });
  });
  it("refuses unavailable colors", () => {
    expect(prepareProductPurchase(product, "blue", 1)).toBeNull();
  });
});

describe("affiliate add-to-cart tracking", () => {
  beforeEach(() => { useCartStore.setState({ items: [] }); vi.clearAllMocks(); });
  it("tracks every successful addition, including repeated additions by the same shopper", async () => {
    const item = prepareProductPurchase(product, "red", 1);
    if (!item) throw new Error("Expected purchasable variant");
    await expect(useCartStore.getState().addItem(item)).resolves.toBe(true);
    await expect(useCartStore.getState().addItem(item)).resolves.toBe(true);
    expect(trackAffiliateAddToCart).toHaveBeenCalledTimes(2);
    expect(useCartStore.getState().items[0]?.quantity).toBe(2);
  });
});

describe("quick purchase without adding to the cart", () => {
  beforeEach(() => { useCartStore.setState({ items: [] }); useQuickPurchaseStore.getState().clear(); });
  it("preserves the normal cart when starting, updating and clearing a direct purchase", () => {
    const item = prepareProductPurchase(product, "red", 1);
    if (!item) throw new Error("Expected purchasable variant");
    const cartItem = { ...item, quantity: 3, lineId: null };
    useCartStore.setState({ items: [cartItem] });
    useQuickPurchaseStore.getState().start(item);
    expect(useQuickPurchaseStore.getState().items).toHaveLength(1);
    expect(useQuickPurchaseStore.getState().items[0]?.quantity).toBe(1);
    useQuickPurchaseStore.getState().updateQuantity("red", 2);
    expect(useQuickPurchaseStore.getState().items[0]?.quantity).toBe(2);
    useQuickPurchaseStore.getState().clear();
    expect(useQuickPurchaseStore.getState().items).toEqual([]);
    expect(useCartStore.getState().items).toEqual([cartItem]);
  });
});