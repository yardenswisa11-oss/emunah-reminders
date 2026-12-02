import { describe, expect, it } from "vitest";
import { checkoutEmailToken } from "./checkoutAuthEmail";

describe("checkout authentication email selection", () => {
  it("uses an entered code rather than a link for club signup", () => {
    expect(checkoutEmailToken("https://auth.example.test/verify?redirect_to=https%3A%2F%2Fbemunashlema.co.il%2Fclub", "123456")).toBe("123456");
  });
  it("uses a code for the inline checkout destination", () => {
    const url = "https://auth.example.test/verify?redirect_to=https%3A%2F%2Fbemunashlema.co.il%2Fcheckout";
    expect(checkoutEmailToken(url, "123456")).toBe("123456");
  });
  it("preserves link-based account confirmation outside checkout", () => {
    expect(checkoutEmailToken("https://auth.example.test/verify?redirect_to=https%3A%2F%2Fbemunashlema.co.il%2Fauth", "123456")).toBe("");
  });
});