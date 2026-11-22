import { describe, it, expect } from "vitest";
import { findVariantImageIndex, getVariantImageIndex } from "./shopify";

const product = (variants: Array<{ id: string; opts: Array<{ name: string; value: string }> }>, imgCount = 8) => ({
  images: { edges: Array.from({ length: imgCount }, (_, i) => ({ node: { url: `u${i}`, altText: null } })) },
  variants: { edges: variants.map((v) => ({ node: { id: v.id, title: v.id, selectedOptions: v.opts } })) },
});

const p = product([
  { id: "שחור", opts: [{ name: "_image", value: "7" }] },
  { id: "לבן", opts: [{ name: "_image", value: "6" }] },
  { id: "אפור", opts: [{ name: "צבע", value: "#888888" }] },
]);

describe("photo for a chosen color", () => {
  it("uses the photo linked in the admin", () => {
    expect(findVariantImageIndex(p, "לבן")).toBe(6);
  });

  it("a color without its own photo gets no photo (not another color's)", () => {
    expect(findVariantImageIndex(p, "אפור")).toBeNull();
  });

  it("a single-variant product uses its main photo", () => {
    const single = product([{ id: "ברירת מחדל", opts: [] }], 1);
    expect(findVariantImageIndex(single, "ברירת מחדל")).toBe(0);
  });

  it("cart thumbnail falls back to the main photo", () => {
    expect(getVariantImageIndex(p, "אפור")).toBe(0);
  });
});
