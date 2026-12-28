import { beforeEach, describe, expect, it, vi } from "vitest";
import { trackGoogleAdsAddToCart, GOOGLE_ADS_ADD_TO_CART, trackGoogleAdsOrderCompleted, GOOGLE_ADS_ORDER_COMPLETED, trackGoogleAdsWhatsAppCheckout } from "./googleAds";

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

describe("Google Ads saved-order conversion", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState({}, "", "/checkout");
    window.gtag = vi.fn();
    canTrack.mockResolvedValue(true);
    readChoice.mockReturnValue(null);
  });
  it("sends a saved unpaid order with its unique number and fixed value", async () => {
    await trackGoogleAdsOrderCompleted({ ok: true, order_number: 51001, payment_status: "pending" });
    expect(window.gtag).toHaveBeenCalledExactlyOnceWith("event", "conversion", {
      send_to: GOOGLE_ADS_ORDER_COMPLETED, value: 1, currency: "ILS", transaction_id: "51001",
    });
  });
  it.each([null, {}, { ok: false, order_number: 51002 }, { ok: true }, { ok: true, order_number: "" }, { ok: true, order_number: NaN }])("does not report failed or unconfirmed outcomes: %j", async (result) => {
    await trackGoogleAdsOrderCompleted(result);
    expect(window.gtag).not.toHaveBeenCalled();
    expect(canTrack).not.toHaveBeenCalled();
  });
  it("deduplicates concurrent successful responses but allows a different order", async () => {
    await Promise.all([trackGoogleAdsOrderCompleted({ ok: true, order_number: 51003 }), trackGoogleAdsOrderCompleted({ ok: true, order_number: "51003" })]);
    expect(window.gtag).toHaveBeenCalledTimes(1);
    await trackGoogleAdsOrderCompleted({ ok: true, order_number: 51004 });
    expect(window.gtag).toHaveBeenCalledTimes(2);
  });
  it("does not treat a retry acknowledgement as a newly completed save", async () => {
    await trackGoogleAdsOrderCompleted({ ok: true, order_number: 51009, duplicate: true });
    expect(window.gtag).not.toHaveBeenCalled();
    expect(canTrack).not.toHaveBeenCalled();
  });
  it("blocks refusal and never replays the same order after later acceptance", async () => {
    readChoice.mockReturnValue("denied");
    await trackGoogleAdsOrderCompleted({ ok: true, order_number: 51005 });
    expect(canTrack).not.toHaveBeenCalled();
    readChoice.mockReturnValue("granted");
    await trackGoogleAdsOrderCompleted({ ok: true, order_number: 51005 });
    expect(window.gtag).not.toHaveBeenCalled();
  });
  it("blocks regional/GPC denial", async () => {
    canTrack.mockResolvedValue(false);
    await trackGoogleAdsOrderCompleted({ ok: true, order_number: 51006 });
    expect(window.gtag).not.toHaveBeenCalled();
  });
  it("honors withdrawal during permission lookup", async () => {
    canTrack.mockImplementationOnce(async () => { readChoice.mockReturnValue("denied"); return true; });
    await trackGoogleAdsOrderCompleted({ ok: true, order_number: 51007 });
    expect(window.gtag).not.toHaveBeenCalled();
  });
  it("never interrupts checkout if tracking fails", async () => {
    window.gtag = vi.fn(() => { throw new Error("tracking unavailable"); });
    await expect(trackGoogleAdsOrderCompleted({ ok: true, order_number: 51008 })).resolves.toBeUndefined();
  });
});

describe("Google Ads WhatsApp checkout event", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    window.history.replaceState({}, "", "/checkout");
    window.gtag = vi.fn();
    canTrack.mockResolvedValue(true);
    readChoice.mockReturnValue(null);
  });

  it("sends the real total once for a saved order and its later WhatsApp click", async () => {
    await trackGoogleAdsWhatsAppCheckout("51010", 264);
    await trackGoogleAdsWhatsAppCheckout("51010", 264);
    expect(window.gtag).toHaveBeenCalledExactlyOnceWith("event", "begin_checkout_whatsapp", {
      value: 264, currency: "ILS",
    });
  });

  it("does not send invalid totals or work without an installed Google tag", async () => {
    await trackGoogleAdsWhatsAppCheckout("51011", Number.NaN);
    expect(window.gtag).not.toHaveBeenCalled();
    const tag = window.gtag;
    window.gtag = undefined;
    await trackGoogleAdsWhatsAppCheckout("51012", 100);
    expect(tag).not.toHaveBeenCalled();
  });
});
