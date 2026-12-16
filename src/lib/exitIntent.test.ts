import { describe, expect, it } from "vitest";
import { EXIT_WHATSAPP_URL, isExitIntentPath, isFastScrollUp } from "@/lib/exitIntent";

describe("shop leaving popup", () => {
  it.each(["/shop", "/shop/premium", "/product/silk-scarf"])("can appear while browsing %s", (path) => {
    expect(isExitIntentPath(path)).toBe(true);
  });

  it.each(["/", "/app", "/checkout", "/order-success", "/admin/products"])(
    "never appears on %s",
    (path) => {
      expect(isExitIntentPath(path)).toBe(false);
    },
  );

  it("sends shoppers to the business WhatsApp number", () => {
    expect(EXIT_WHATSAPP_URL.startsWith("https://wa.me/972539419361?text=")).toBe(true);
  });

  it("treats a quick flick up after deep scrolling as leaving, but not slow or shallow scrolling", () => {
    expect(isFastScrollUp(1500, 1100, 150, 1500)).toBe(true);
    expect(isFastScrollUp(1500, 1400, 150, 1500)).toBe(false);
    expect(isFastScrollUp(1500, 1100, 1000, 1500)).toBe(false);
    expect(isFastScrollUp(500, 100, 150, 500)).toBe(false);
  });
});
