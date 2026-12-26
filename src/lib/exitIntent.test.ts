import { describe, expect, it } from "vitest";
import { EXIT_WHATSAPP_URL, isExitIntentPath } from "@/lib/exitIntent";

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

});
