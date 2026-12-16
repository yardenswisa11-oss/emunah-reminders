import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const canTrack = vi.fn<(purpose: string) => Promise<boolean>>();
vi.mock("@/lib/consent", () => ({
  canTrack: (purpose: string) => canTrack(purpose),
  onConsentChange: () => () => {},
}));

import {
  isRecordedShopPath,
  resetShopInsightsForTest,
  shieldShopInsights,
  SHOP_INSIGHTS_BLOCK_CLASS,
  SHOP_INSIGHTS_SCRIPT_ID,
  syncShopInsights,
} from "@/lib/shopInsights";

const HOST = "bemunashlema.co.il";
const script = () => document.getElementById(SHOP_INSIGHTS_SCRIPT_ID) as HTMLScriptElement | null;
const blocked = () => document.body.classList.contains(SHOP_INSIGHTS_BLOCK_CLASS);

describe("shop visitor recordings", () => {
  beforeEach(() => {
    canTrack.mockResolvedValue(true);
    resetShopInsightsForTest();
  });
  afterEach(() => {
    script()?.remove();
    document.body.classList.remove(SHOP_INSIGHTS_BLOCK_CLASS);
    delete window.NXTPROTrack;
    delete window.__NXTPRO_AB_REVERT__;
  });

  it.each(["/shop", "/shop/premium", "/product/silk-scarf", "/daily", "/about"])("records browse page %s", (path) => {
    expect(isRecordedShopPath(path)).toBe(true);
  });

  it.each([
    "/checkout", "/order-success", "/club", "/gift-card", "/auth", "/shop-login", "/reset-password",
    "/admin/orders", "/decrypt-card", "/", "/app", "/giveaway", "/win",
  ])("never records private page %s", async (path) => {
    expect(isRecordedShopPath(path)).toBe(false);
    expect(await syncShopInsights(() => path, HOST)).toBe(false);
    expect(script()).toBeNull();
    expect(blocked()).toBe(true);
  });

  it("does not load without the visitor's consent", async () => {
    canTrack.mockResolvedValue(false);
    expect(await syncShopInsights(() => "/shop", HOST)).toBe(false);
    expect(canTrack).toHaveBeenCalledWith("analytics");
    expect(script()).toBeNull();
    expect(blocked()).toBe(true);
  });

  it("does not load outside the real shop domain", async () => {
    expect(await syncShopInsights(() => "/shop", "localhost")).toBe(false);
    expect(script()).toBeNull();
  });

  it("loads once for a consenting visitor and switches off design changes", async () => {
    const revert = vi.fn();
    window.__NXTPRO_AB_REVERT__ = revert;
    expect(await syncShopInsights(() => "/shop", `www.${HOST}`)).toBe(true);
    expect(await syncShopInsights(() => "/shop/premium", HOST)).toBe(false);
    expect(document.querySelectorAll(`#${SHOP_INSIGHTS_SCRIPT_ID}`)).toHaveLength(1);
    expect(blocked()).toBe(false);
    script()?.onload?.(new Event("load"));
    expect(revert).toHaveBeenCalledTimes(1);
  });

  it("stops and blocks the recording at checkout and restarts it back in the shop", async () => {
    const tracker = { startRecording: vi.fn(), stopRecording: vi.fn() };
    window.NXTPROTrack = tracker;
    await syncShopInsights(() => "/shop", HOST);
    script()?.onload?.(new Event("load"));
    expect(tracker.stopRecording).not.toHaveBeenCalled();

    shieldShopInsights("/checkout");
    expect(blocked()).toBe(true);
    expect(tracker.stopRecording).toHaveBeenCalledTimes(1);
    expect(tracker.startRecording).not.toHaveBeenCalled();

    shieldShopInsights("/product/silk-scarf");
    expect(blocked()).toBe(false);
    expect(tracker.startRecording).toHaveBeenCalledTimes(1);
  });

  it("keeps the shop working when the provider's code throws", async () => {
    window.NXTPROTrack = {
      stopRecording: () => {
        throw new Error("provider failure");
      },
    };
    await syncShopInsights(() => "/shop", HOST);
    script()?.onload?.(new Event("load"));
    expect(() => shieldShopInsights("/checkout")).not.toThrow();
    expect(blocked()).toBe(true);
  });
});
