import { describe, expect, it } from "vitest";
import { SHOP_CATEGORIES, hasMainProductCategory, findShopCategory, productInCategory, shopCategoryPath, productInDailySelection } from "./shopCategories";

describe("shop category pages", () => {
  it("shows a product only in the category of its exact type", () => {
    const premium = findShopCategory("premium")!;
    expect(productInCategory(["מטפחות פרימיום"], premium)).toBe(true);
    expect(productInCategory(["מטפחות משולבות"], premium)).toBe(false);
    expect(productInCategory(undefined, premium)).toBe(false);
  });

  it("gives every category its own page address and unique title", () => {
    const paths = SHOP_CATEGORIES.map((c) => shopCategoryPath(c.key));
    expect(paths).toEqual(["/shop/evening", "/shop/special", "/shop/premium", "/shop/daily", "/shop/long", "/shop/square", "/shop/volume"]);
    expect(new Set(SHOP_CATEGORIES.map((c) => c.seoTitle)).size).toBe(SHOP_CATEGORIES.length);
  });

  it("accepts everyday scarves alone as a required main category", () => {
    expect(hasMainProductCategory(["מטפחות יומיומיות"])).toBe(true);
    expect(productInCategory(["מטפחות יומיומיות"], findShopCategory("daily")!)).toBe(true);
  });
  it("accepts square scarves alone as a required main category", () => {
    expect(hasMainProductCategory(["מטפחות מרובעות"])).toBe(true);
    expect(productInCategory(["מטפחות מרובעות"], findShopCategory("square")!)).toBe(true);
    expect(hasMainProductCategory(["תחרה"])).toBe(false);
  });

  it("does not recognise an unknown category", () => {
    expect(findShopCategory("nope")).toBeUndefined();
  });

  it("accepts long scarves as a main category and includes them in the everyday filter", () => {
    expect(hasMainProductCategory(["לונגים"])).toBe(true);
    expect(productInCategory(["לונגים"], findShopCategory("long")!)).toBe(true);
    expect(productInCategory(["מטפחות מרובעות"], findShopCategory("long")!)).toBe(false);
    expect(productInDailySelection(["לונגים"], "long")).toBe(true);
    expect(productInDailySelection(["לונגים"])).toBe(true);
    expect(productInDailySelection(["לונגים"], "square")).toBe(false);
  });

  it("includes both long and square scarves in the everyday all selection", () => {
    expect(productInDailySelection(["מטפחות יומיומיות"])).toBe(true);
    expect(productInDailySelection(["מטפחות מרובעות"])).toBe(true);
    expect(productInDailySelection(["מטפחות פרימיום"])).toBe(false);
    expect(productInDailySelection(undefined)).toBe(false);
  });

  it("separates long scarves from squares, including products tagged with both", () => {
    expect(productInDailySelection(["מטפחות יומיומיות"], "long")).toBe(true);
    expect(productInDailySelection(["מטפחות מרובעות"], "long")).toBe(false);
    expect(productInDailySelection(["מטפחות יומיומיות", "מטפחות מרובעות"], "long")).toBe(false);
    expect(productInDailySelection(["מטפחות יומיומיות"], "square")).toBe(false);
    expect(productInDailySelection(["מטפחות מרובעות"], "square")).toBe(true);
    expect(productInDailySelection(["מטפחות יומיומיות", "מטפחות מרובעות"], "square")).toBe(true);
  });
});
