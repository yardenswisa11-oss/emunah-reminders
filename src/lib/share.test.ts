import { describe, expect, it } from "vitest";
import { getPublicAppUrl } from "./share";

describe("public app and shop links", () => {
  it("uses /app for the reminders app's default public link", () => {
    expect(getPublicAppUrl()).toBe("https://www.bemunashlema.co.il/app");
    expect(getPublicAppUrl("/")).toBe("https://www.bemunashlema.co.il/app");
  });

  it("keeps reminder sections on /app", () => {
    expect(getPublicAppUrl("/#prayer-wall")).toBe("https://www.bemunashlema.co.il/app#prayer-wall");
  });

  it("leaves explicit shop links unchanged", () => {
    expect(getPublicAppUrl("/shop")).toBe("https://www.bemunashlema.co.il/shop");
  });
});
