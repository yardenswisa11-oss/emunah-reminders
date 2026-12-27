import { describe, expect, it, beforeEach, vi } from "vitest";
import type { ShopifyProduct } from "./shopify";
import { prepareCardPurchase, prepareProductPurchase } from "./productPurchase";
import { mobileCardVariant } from "./shopColorCards";
import { trackAffiliateAddToCart } from "@/lib/affiliate";
import { trackGoogleAdsAddToCart } from "@/lib/googleAds";
import { useQuickPurchaseStore } from "@/stores/quickPurchaseStore";
import { useCartStore } from "@/stores/cartStore";

vi.mock("@/lib/metaPixel", () => ({ metaTrack: vi.fn() }));
vi.mock("@/lib/affiliate", () => ({ trackAffiliateAddToCart: vi.fn() }));
vi.mock("@/lib/googleAds", () => ({ trackGoogleAdsAddToCart: vi.fn().mockResolvedValue(undefined) }));

const product: ShopifyProduct = { node: {
  id: "scarf", title: "מטפחת", description: "", handle: "scarf", options: [],
  images: { edges: [] }, priceRange: { minVariantPrice: { amount: "100", currencyCode: "ILS" } },
  variants: { edges: [
    { node: { id: "red", title: "אדום", availableForSale: true, price: { amount: "100", currencyCode: "ILS" }, selectedOptions: [{ name: "צבע", value: "#ff0000" }] } },
    { node: { id: "blue", title: "כחול", availableForSale: false, price: { amount: "100", currencyCode: "ILS" }, selectedOptions: [] } },
  ] },
} };

describe("all-device direct card addition", () => {
  it("adds the color displayed by a generic card directly even with multiple available colors", async () => {
    useCartStore.setState({ items: [] });
    const multiple = structuredClone(product);
    multiple.node.variants.edges[1]!.node.availableForSale = true;
    const displayed = mobileCardVariant(multiple);
    const item = prepareCardPurchase(multiple, displayed?.id);
    if (!item) throw new Error("Expected the displayed color to be purchasable");
    await expect(useCartStore.getState().addItem(item)).resolves.toBe(true);
    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().items[0]).toMatchObject({ variantId: "red", quantity: 1 });
  });
  it("adds one unit of the pictured variant without another color choice", () => {
    expect(prepareCardPurchase(product, "red")).toMatchObject({ variantId: "red", quantity: 1 });
  });
  it("never substitutes another color for a sold-out or removed pictured variant", () => {
    expect(prepareCardPurchase(product, "blue")).toBeNull();
    expect(prepareCardPurchase(product, "removed")).toBeNull();
  });
  it("adds the only available option on a generic card", () => {
    expect(prepareCardPurchase(product)).toMatchObject({ variantId: "red", quantity: 1 });
  });
  it("does not guess a color on a generic card with several available colors", () => {
    const multiple = structuredClone(product);
    multiple.node.variants.edges[1]!.node.availableForSale = true;
    expect(prepareCardPurchase(multiple)).toBeNull();
  });
  it("refuses a pictured variant with zero stock", () => {
    const empty = structuredClone(product);
    Object.assign(empty.node.variants.edges[0]!.node, { quantityAvailable: 0 });
    expect(prepareCardPurchase(empty, "red")).toBeNull();
  });
});

describe("explicit color selection", () => {
  it("does not add a default color before the shopper chooses", () => {
    expect(prepareProductPurchase(product, null, 1)).toBeNull();
  });
  it("keeps the chosen color in the purchase", () => {
    expect(prepareProductPurchase(product, "red", 1)).toMatchObject({ variantId: "red", variantTitle: "אדום", selectedOptions: [{ name: "צבע", value: "#ff0000" }] });
  });
  it("adds the product page's selected color and quantity directly to the cart", async () => {
    useCartStore.setState({ items: [] });
    const item = prepareProductPurchase(product, "red", 3);
    if (!item) throw new Error("Expected selected color to be purchasable");
    await expect(useCartStore.getState().addItem(item)).resolves.toBe(true);
    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().items[0]).toMatchObject({ variantId: "red", variantTitle: "אדום", quantity: 3 });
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
    expect(trackGoogleAdsAddToCart).toHaveBeenCalledTimes(2);
    expect(useCartStore.getState().items[0]?.quantity).toBe(2);
  });
  it("never reports a failed or stock-limited addition", async () => {
    const item = prepareProductPurchase(product, "red", 1)!;
    await expect(useCartStore.getState().addItem({ ...item, variantId: "blue" })).resolves.toBe(false);
    const limited = structuredClone(product);
    Object.assign(limited.node.variants.edges[0]!.node, { quantityAvailable: 1 });
    await expect(useCartStore.getState().addItem({ ...item, product: limited, quantity: 2 })).resolves.toBe(false);
    await expect(useCartStore.getState().addItem({ ...item, product: limited })).resolves.toBe(false);
    expect(trackGoogleAdsAddToCart).not.toHaveBeenCalled();
  });
  it("does not report cart hydration, quantity edits or direct purchase", async () => {
    const item = prepareProductPurchase(product, "red", 1)!;
    useCartStore.setState({ items: [{ ...item, lineId: null }] });
    await useCartStore.getState().updateQuantity("red", 2);
    useQuickPurchaseStore.getState().start(item);
    expect(trackGoogleAdsAddToCart).not.toHaveBeenCalled();
  });
});

describe("quick purchase without adding to the cart", () => {
  beforeEach(() => { useCartStore.setState({ items: [] }); useQuickPurchaseStore.getState().clear(); });
  it("starts with the color and quantity already selected on the product page", () => {
    const item = prepareProductPurchase(product, "red", 2);
    if (!item) throw new Error("Expected the selected color to be purchasable");
    useQuickPurchaseStore.getState().start(item);
    expect(useQuickPurchaseStore.getState().items).toHaveLength(1);
    expect(useQuickPurchaseStore.getState().items[0]).toMatchObject({ variantId: "red", variantTitle: "אדום", quantity: 2 });
  });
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