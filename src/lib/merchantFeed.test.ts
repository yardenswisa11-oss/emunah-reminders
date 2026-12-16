import { describe, expect, it } from "vitest";
import { buildFeedItems, renderFeedXml, type FeedProductRow } from "./merchantFeed";

const SITE = "https://bemunashlema.co.il";
const img = (n: number) => ({ url: `https://cdn.test/${n}.jpg?a=1&b=2`, position: n });

const premium: FeedProductRow = {
  id: "p1",
  slug: "מטפחת-גאולה",
  title: "מטפחת דגם גאולה",
  description: "בד רך <b>ונעים</b>",
  product_type: ["מטפחות פרימיום"],
  price: "170.00",
  product_images: [img(1), img(0), img(2)],
  product_variants: [
    { title: "שחור ", stock: 4, position: 0, options: [{ name: "_image", value: "2" }] },
    { title: "צבע לבן", stock: 0, position: 1, options: [] },
  ],
};
const volumizer: FeedProductRow = {
  id: "p2",
  slug: "bobo",
  title: "בובו נמוך",
  description: null,
  product_type: ["נפחים"],
  price: 135,
  product_images: [img(0)],
  product_variants: [{ title: "ברירת מחדל", stock: 3, position: 0, options: [] }],
};

describe("Google Merchant feed", () => {
  it("lists one item per color with the launch price as sale price", () => {
    const items = buildFeedItems([premium], SITE);
    expect(items).toHaveLength(2);
    const [black, white] = items;
    expect(black?.price).toBe("170.00 ILS");
    expect(black?.salePrice).toBe("136.00 ILS");
    expect(black?.color).toBe("שחור");
    expect(black?.groupId).toBe("p1");
    expect(black?.imageLink).toBe(img(2).url);
    expect(black?.availability).toBe("in_stock");
    expect(white?.color).toBe("לבן");
    expect(white?.availability).toBe("out_of_stock");
    expect(white?.imageLink).toBe(img(0).url);
    expect(black?.id).not.toBe(white?.id);
    expect(black?.link).toBe(`${SITE}/product/${encodeURIComponent("מטפחת-גאולה")}`);
  });

  it("keeps the same Google ID when the color stays the same", () => {
    const again = buildFeedItems([{ ...premium, product_variants: [...premium.product_variants].reverse() }], SITE);
    const ids = buildFeedItems([premium], SITE).map((i) => i.id).sort();
    expect(again.map((i) => i.id).sort()).toEqual(ids);
  });

  it("shows a regular product at full price with no sale price or color", () => {
    const [item] = buildFeedItems([volumizer], SITE);
    expect(item?.id).toBe("p2");
    expect(item?.price).toBe("135.00 ILS");
    expect(item?.salePrice).toBeNull();
    expect(item?.color).toBeNull();
    expect(item?.groupId).toBeNull();
    expect(item?.googleCategory).toContain("Hair Accessories");
    expect(item?.description).toContain("בובו נמוך");
  });

  it("leaves out products with no photo or no price", () => {
    expect(buildFeedItems([{ ...volumizer, product_images: [] }, { ...volumizer, price: 0 }], SITE)).toEqual([]);
  });

  it("renders escaped XML with the required Google fields", () => {
    const xml = renderFeedXml(buildFeedItems([premium, volumizer], SITE), SITE);
    expect(xml).toContain('xmlns:g="http://base.google.com/ns/1.0"');
    expect(xml).toContain("<g:description>בד רך &lt;b&gt;ונעים&lt;/b&gt;</g:description>");
    expect(xml).toContain("a=1&amp;b=2");
    expect(xml).toContain("<g:brand>באמונה שלמה</g:brand>");
    expect(xml).toContain("<g:sale_price>136.00 ILS</g:sale_price>");
    expect(xml.match(/<item>/g)).toHaveLength(3);
  });
});
