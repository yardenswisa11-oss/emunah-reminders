import { describe, it, expect } from "vitest";
import { orderLinePhotoUrl } from "../../supabase/functions/_shared/variantPhoto";

const photos = [
  { url: "beige", position: 2 },
  { url: "main", position: 0 },
  { url: "black", position: 1, alt_text: "מטפחת שחור" },
];

describe("photo shown for an ordered color", () => {
  it("shows the photo linked to the ordered color, not the main photo", () => {
    expect(orderLinePhotoUrl(photos, { title: "בז'", options: [{ name: "_image", value: "2" }] })).toBe("beige");
  });
  it("finds the color's photo by its description", () => {
    expect(orderLinePhotoUrl(photos, { title: "שחור", options: [] })).toBe("black");
  });
  it("falls back to the main photo when the color has no photo of its own", () => {
    expect(orderLinePhotoUrl(photos, { title: "ירוק", options: [{ name: "_image", value: "9" }] })).toBe("main");
    expect(orderLinePhotoUrl(photos, null)).toBe("main");
  });
  it("has no photo when the product has none", () => {
    expect(orderLinePhotoUrl([], { title: "בז'" })).toBeNull();
  });
});
