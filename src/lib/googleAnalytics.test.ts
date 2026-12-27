import { beforeEach, describe, expect, it, vi } from "vitest";
import { GOOGLE_ANALYTICS_ID, trackGoogleAnalyticsAddToCart } from "./googleAnalytics";

const { canTrack, readChoice } = vi.hoisted(() => ({ canTrack: vi.fn(), readChoice: vi.fn() }));
vi.mock("@/lib/consent", () => ({ canTrack, readChoice, onConsentChange: vi.fn() }));

const item = { id: "p1", name: "מטפחת", variant: "ורוד", unitPrice: 140, quantity: 2 };

describe("Google Analytics add_to_cart after a successful cart addition", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState({}, "", "/shop");
    window.gtag = vi.fn();
    canTrack.mockResolvedValue(true);
    readChoice.mockReturnValue(null);
  });
  it("sends exactly one add_to_cart to Analytics only, with the added product", async () => {
    await trackGoogleAnalyticsAddToCart(item);
    expect(window.gtag).toHaveBeenCalledExactlyOnceWith("event", "add_to_cart", {
      send_to: GOOGLE_ANALYTICS_ID,
      currency: "ILS",
      value: 280,
      items: [{ item_id: "p1", item_name: "מטפחת", item_variant: "ורוד", price: 140, quantity: 2 }],
    });
    expect(canTrack).toHaveBeenCalledWith("analytics");
  });
  it("sends nothing when analytics was refused", async () => {
    readChoice.mockReturnValue("denied");
    await trackGoogleAnalyticsAddToCart(item);
    expect(window.gtag).not.toHaveBeenCalled();
  });
  it("sends nothing where consent is required and not given", async () => {
    canTrack.mockResolvedValue(false);
    await trackGoogleAnalyticsAddToCart(item);
    expect(window.gtag).not.toHaveBeenCalled();
  });
  it("never sends outside shop pages", async () => {
    window.history.replaceState({}, "", "/app");
    await trackGoogleAnalyticsAddToCart(item);
    expect(window.gtag).not.toHaveBeenCalled();
  });
});
