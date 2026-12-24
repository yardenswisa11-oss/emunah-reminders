import { describe, it, expect, vi } from "vitest";
import { removeUnusedShopPhotos, shopPhotoPath } from "./shopPhotoCleanup";

const link = (path: string) => `https://x.supabase.co/storage/v1/object/sign/product-images/${path}?token=abc`;

function client(counts: { product_images?: number | null; category_images?: number | null; order_items?: number | null }) {
  const remove = vi.fn(async () => ({ error: null }));
  const from = (table: keyof typeof counts) => ({
    select: () => ({ like: async () => {
      const count = table in counts ? counts[table] : 0;
      return count === null ? { count: null, error: { message: "denied" } } : { count, error: null };
    } }),
  });
  return { api: { from, storage: { from: () => ({ remove }) } } as never, remove };
}

describe("removed shop photos", () => {
  it("reads the stored path from a photo link", () => {
    expect(shopPhotoPath(link("a-1.jpeg"))).toBe("a-1.jpeg");
    expect(shopPhotoPath(link("categories/sale-v4.jpg"))).toBe("categories/sale-v4.jpg");
  });
  it("ignores links that are not stored shop photos", () => {
    expect(shopPhotoPath("https://example.com/a.jpg")).toBeNull();
    expect(shopPhotoPath("/assets/cat-lace.jpg")).toBeNull();
    expect(shopPhotoPath(link("../other/a.jpg"))).toBeNull();
    expect(shopPhotoPath(link("a%25.jpg"))).toBeNull();
    expect(shopPhotoPath(null)).toBeNull();
  });
  it("deletes a photo nothing shows any more", async () => {
    const c = client({});
    expect(await removeUnusedShopPhotos(c.api, [link("old.jpg"), link("old.jpg")])).toEqual(["old.jpg"]);
    expect(c.remove).toHaveBeenCalledWith(["old.jpg", "thumbs/old.webp"]);
  });
  it("keeps a photo still shown on a product, a category or a past order", async () => {
    for (const counts of [{ product_images: 1 }, { category_images: 1 }, { order_items: 2 }]) {
      const c = client(counts);
      expect(await removeUnusedShopPhotos(c.api, [link("used.jpg")])).toEqual([]);
      expect(c.remove).not.toHaveBeenCalled();
    }
  });
  it("keeps the photo when a lookup fails", async () => {
    const c = client({ order_items: null });
    expect(await removeUnusedShopPhotos(c.api, [link("unsure.jpg")])).toEqual([]);
    expect(c.remove).not.toHaveBeenCalled();
  });
});
