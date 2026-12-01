import { describe, expect, it } from "vitest";
import { SHOP_CATEGORIES, findShopCategory, productInCategory, shopCategoryPath } from "./shopCategories";

describe("shop category pages", () => {
  it("shows a product only in the category of its exact type", () => {
    const premium = findShopCategory("premium")!;
    expect(productInCategory(["מטפחות פרימיום"], premium)).toBe(true);
    expect(productInCategory(["מטפחות משולבות"], premium)).toBe(false);
    expect(productInCategory(undefined, premium)).toBe(false);
  });

  it("gives every category its own page address and unique title", () => {
    const paths = SHOP_CATEGORIES.map((c) => shopCategoryPath(c.key));
    expect(paths).toEqual(["/shop/evening", "/shop/special", "/shop/premium", "/shop/volume"]);
    expect(new Set(SHOP_CATEGORIES.map((c) => c.seoTitle)).size).toBe(SHOP_CATEGORIES.length);
  });

  it("does not recognise an unknown category", () => {
    expect(findShopCategory("nope")).toBeUndefined();
  });
});
