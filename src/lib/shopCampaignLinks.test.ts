import { describe, expect, it } from "vitest";
import { GOOGLE_SHOP_TARGETS, PAID_SHOP_TARGETS, isEveningScarfProduct, isScarfProduct, shopCampaignLink } from "./shopCampaignLinks";

describe("combined scarf campaign", () => {
  it("includes premium, combined and special-design scarves but not volumizers", () => {
    const products = [
      { id: "premium", types: ["מטפחות פרימיום"] },
      { id: "combined", types: ["מטפחות משולבות"] },
      { id: "special", types: ["מטפחות בעיצוב מיוחד"] },
      { id: "volume", types: ["נפחים"] },
      { id: "none", types: [] },
    ];
    expect(products.filter((p) => isScarfProduct(p.types)).map((p) => p.id))
      .toEqual(["premium", "combined", "special"]);
    expect(isScarfProduct(undefined)).toBe(false);
  });

  it("offers one combined scarf target, a volumizer target and an everyday-scarves target", () => {
    expect(GOOGLE_SHOP_TARGETS.map((target) => target.key)).toEqual(["scarves", "volume", "daily"]);
  });

  it("opens the combined collection without changing paid-ad attribution", () => {
    const url = new URL(shopCampaignLink("https://bemunashlema.co.il/shop?ref=google-ads&utm_source=google&utm_medium=cpc&utm_campaign=google-ads", "scarves"));
    expect(url.searchParams.get("cat")).toBe("scarves");
    expect(url.hash).toBe("#products");
    expect(url.searchParams.get("ref")).toBe("google-ads");
    expect(url.searchParams.get("utm_source")).toBe("google");
    expect(url.searchParams.get("utm_campaign")).toBe("google-ads-scarves");
  });

  it("sends the everyday-scarves link to the shop category and keeps the affiliate id", () => {
    const url = new URL(shopCampaignLink("https://bemunashlema.co.il/shop?ref=noa&utm_source=google&utm_medium=cpc&utm_campaign=noa", "daily"));
    expect(url.pathname).toBe("/shop/daily");
    expect(url.searchParams.get("ref")).toBe("noa");
    expect(url.searchParams.get("utm_campaign")).toBe("noa-daily");
    expect(url.searchParams.get("utm_content")).toBe("daily");
    expect(url.searchParams.get("cat")).toBeNull();
  });

  it("offers exactly evening scarves, everyday scarves and volumizers for paid ads", () => {
    expect(PAID_SHOP_TARGETS.map((target) => target.key)).toEqual(["evening-scarves", "daily", "volume"]);
  });

  it("excludes everyday, long and square scarves from the evening campaign", () => {
    expect(["מטפחות פרימיום", "מטפחות משולבות", "מטפחות בעיצוב מיוחד"].every((type) => isEveningScarfProduct([type]))).toBe(true);
    expect(["מטפחות יומיומיות", "לונגים", "מטפחות מרובעות", "נפחים"].some((type) => isEveningScarfProduct([type]))).toBe(false);
    expect(isEveningScarfProduct(undefined)).toBe(false);
  });

  it.each(["facebook-paid", "google-ads"])("preserves %s attribution on each paid destination", (ref) => {
    for (const target of PAID_SHOP_TARGETS) {
      const url = new URL(shopCampaignLink(`https://bemunashlema.co.il/shop?ref=${ref}&utm_campaign=${ref}`, target.key));
      expect(url.pathname).toBe(target.path);
      expect(url.searchParams.get("ref")).toBe(ref);
      expect(url.searchParams.get("utm_content")).toBe(target.key);
      expect(url.searchParams.get("cat")).toBe(target.key === "evening-scarves" ? "evening-scarves" : null);
      expect(url.hash).toBe(target.key === "evening-scarves" ? "#products" : "");
    }
  });

  it("sends volumizer shoppers straight to the dedicated category without changing attribution", () => {
    const url = new URL(shopCampaignLink("https://bemunashlema.co.il/shop?ref=noa&utm_source=google&utm_medium=cpc&utm_campaign=noa", "volume"));
    expect(url.pathname).toBe("/shop/volume");
    expect(url.searchParams.get("cat")).toBeNull();
    expect(url.searchParams.get("ref")).toBe("noa");
    expect(url.searchParams.get("utm_content")).toBe("volume");
    expect(url.searchParams.get("utm_campaign")).toBe("noa-volume");
  });

  it("clears an old category and anchor when changing to a dedicated target", () => {
    const url = new URL(shopCampaignLink("https://bemunashlema.co.il/shop?ref=tohar&cat=scarves#products", "volume"));
    expect(url.pathname).toBe("/shop/volume");
    expect(url.searchParams.get("cat")).toBeNull();
    expect(url.hash).toBe("");
    expect(url.searchParams.get("ref")).toBe("tohar");
  });
});
