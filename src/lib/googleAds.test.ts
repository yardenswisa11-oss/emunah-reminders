import { beforeEach, describe, expect, it, vi } from "vitest";
import { trackGoogleAdsAddToCart, GOOGLE_ADS_ADD_TO_CART } from "./googleAds";

const { canTrack, readChoice } = vi.hoisted(() => ({ canTrack: vi.fn(), readChoice: vi.fn() }));
vi.mock("@/lib/consent", () => ({ canTrack, readChoice, onConsentChange: vi.fn() }));

describe("Google Ads successful cart conversion", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState({}, "", "/shop");
    window.gtag = vi.fn();
    canTrack.mockResolvedValue(true);
    readChoice.mockReturnValue(null);
  });
  it("sends exactly one fixed-value conversion per successful action without loading or configuring tags", async () => {
    await trackGoogleAdsAddToCart();
    expect(window.gtag).toHaveBeenCalledExactlyOnceWith("event", "conversion", {
      send_to: GOOGLE_ADS_ADD_TO_CART, value: 1.0, currency: "ILS",
    });
  });
  it("blocks advertising refusal even if analytics is allowed", async () => {
    readChoice.mockReturnValue("denied");
    await trackGoogleAdsAddToCart();
    expect(window.gtag).not.toHaveBeenCalled();
    expect(canTrack).not.toHaveBeenCalled();
  });
  it("blocks regional or GPC denial without replay", async () => {
    canTrack.mockResolvedValue(false);
    await trackGoogleAdsAddToCart();
    expect(canTrack).toHaveBeenCalledWith("advertising");
    expect(window.gtag).not.toHaveBeenCalled();
    canTrack.mockResolvedValue(true);
    expect(window.gtag).not.toHaveBeenCalled();
  });
  it("honors withdrawal while permission lookup is pending", async () => {
    canTrack.mockImplementationOnce(async () => { readChoice.mockReturnValue("denied"); return true; });
    await trackGoogleAdsAddToCart();
    expect(window.gtag).not.toHaveBeenCalled();
  });
  it("never sends outside shop pages", async () => {
    window.history.replaceState({}, "", "/app");
    await trackGoogleAdsAddToCart();
    expect(window.gtag).not.toHaveBeenCalled();
  });
});