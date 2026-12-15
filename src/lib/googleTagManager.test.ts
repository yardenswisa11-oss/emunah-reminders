import {
  isShopGoogleTagManagerPath,
  loadShopGoogleTagManager,
  SHOP_GOOGLE_TAG_MANAGER_ID,
} from "@/lib/googleTagManager";

describe("shop Google Tag Manager", () => {
  beforeEach(() => {
    document.getElementById("shop-google-tag-manager")?.remove();
    delete window.dataLayer;
    delete window.gtag;
  });

  afterEach(() => {
    document.getElementById("shop-google-tag-manager")?.remove();
    delete window.dataLayer;
    delete window.gtag;
  });

  it.each(["/shop", "/shop/premium", "/product/silk-scarf", "/checkout"])(
    "loads on the public shop path %s",
    (path) => {
      expect(isShopGoogleTagManagerPath(path)).toBe(true);
    },
  );

  it.each(["/", "/app", "/auth", "/shop-login", "/admin/products"])(
    "does not load outside the public shop: %s",
    (path) => {
      expect(isShopGoogleTagManagerPath(path)).toBe(false);
      expect(loadShopGoogleTagManager(path)).toBe(false);
      expect(document.getElementById("shop-google-tag-manager")).toBeNull();
    },
  );

  it("adds the requested container and initializes gtag only once", () => {
    expect(loadShopGoogleTagManager("/shop")).toBe(true);
    expect(loadShopGoogleTagManager("/shop/premium")).toBe(false);

    const scripts = document.querySelectorAll("#shop-google-tag-manager");
    expect(scripts).toHaveLength(1);
    expect(scripts[0]).toHaveAttribute(
      "src",
      `https://www.googletagmanager.com/gtm.js?id=${SHOP_GOOGLE_TAG_MANAGER_ID}`,
    );
    expect(scripts[0]).toHaveAttribute("async");
    expect(window.gtag).toEqual(expect.any(Function));
    expect(window.dataLayer).toHaveLength(1);
  });
});
