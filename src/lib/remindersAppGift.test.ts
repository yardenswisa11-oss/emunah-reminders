import { describe, expect, it } from "vitest";
import { remindersAppGift, remindersAppGiftUrl } from "../../supabase/functions/_shared/reminders-app-gift";

describe("post-purchase reminders app destination", () => {
  it("opens the reminders app at the site root, not the shop", () => {
    expect(remindersAppGiftUrl("https://bemunashlema.co.il/shop")).toBe("https://bemunashlema.co.il/");
  });

  it("keeps the purchase gift on the site's origin and drops checkout parameters", () => {
    const url = new URL(remindersAppGiftUrl("https://bemunashlema.co.il/checkout?gift=1"));
    expect(url.origin).toBe("https://bemunashlema.co.il");
    expect(url.pathname).toBe("/");
    expect(url.search).toBe("");
    expect(remindersAppGift(url.origin).text).toContain(url.href);
  });
});