import {
  isShopClarityPath,
  loadShopClarity,
  SHOP_CLARITY_ID,
  syncShopClarity,
} from "@/lib/shopClarity";

const SCRIPT_ID = "shop-microsoft-clarity";

function setConsent(choice: "granted" | "denied") {
  localStorage.setItem("cookie_consent_analytics", JSON.stringify({ choice, at: Date.now() }));
}

describe("shop Microsoft Clarity", () => {
  beforeEach(() => {
    document.getElementById(SCRIPT_ID)?.remove();
    delete window.clarity;
    localStorage.clear();
  });

  afterEach(() => {
    document.getElementById(SCRIPT_ID)?.remove();
    delete window.clarity;
    localStorage.clear();
  });

  it.each(["/shop", "/shop/premium", "/product/silk-scarf", "/checkout"])(
    "treats the public shop path %s as recordable",
    (path) => {
      expect(isShopClarityPath(path)).toBe(true);
    },
  );

  it.each(["/", "/app", "/auth", "/shop-login", "/admin/products"])(
    "never loads outside the public shop: %s",
    async (path) => {
      setConsent("granted");
      expect(isShopClarityPath(path)).toBe(false);
      expect(await syncShopClarity(path)).toBe(false);
      expect(document.getElementById(SCRIPT_ID)).toBeNull();
    },
  );

  it("loads the requested project once on a shop page when analytics consent is granted", async () => {
    setConsent("granted");

    expect(await syncShopClarity("/shop")).toBe(true);
    expect(await syncShopClarity("/shop/premium")).toBe(false);

    const scripts = document.querySelectorAll(`#${SCRIPT_ID}`);
    expect(scripts).toHaveLength(1);
    expect(scripts[0]).toHaveAttribute("src", `https://www.clarity.ms/tag/${SHOP_CLARITY_ID}`);
    expect(scripts[0]).toHaveAttribute("async");
    expect(window.clarity).toEqual(expect.any(Function));
  });

  it("does not load when analytics consent is denied", async () => {
    setConsent("denied");

    expect(await syncShopClarity("/shop")).toBe(false);
    expect(document.getElementById(SCRIPT_ID)).toBeNull();
  });

  it("adds the tag only once even when called directly twice", () => {
    setConsent("granted");

    expect(loadShopClarity("/shop")).toBe(true);
    expect(loadShopClarity("/shop")).toBe(false);
    expect(document.querySelectorAll(`#${SCRIPT_ID}`)).toHaveLength(1);
  });
});
