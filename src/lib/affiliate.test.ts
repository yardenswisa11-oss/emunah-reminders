import { describe, it, expect } from "vitest";
import { campaignFromSearch, readStoredCampaign, readStoredRef, refFromSearch, shouldCaptureAffiliateVisit } from "./affiliate";

describe("affiliate attribution", () => {
  it("keeps the ref for 30 days only", () => {
    const at = Date.UTC(2026, 0, 1);
    const raw = JSON.stringify({ ref: "noa", at });
    expect(readStoredRef(raw, at + 29 * 86_400_000)).toBe("noa");
    expect(readStoredRef(raw, at + 31 * 86_400_000)).toBeNull();
  });
  it("reads ref links and paid ad clicks", () => {
    expect(refFromSearch("?ref=Noa-K")).toBe("noa-k");
    expect(refFromSearch("?gclid=x")).toBe("google-ads");
    expect(refFromSearch("?fbclid=x")).toBe("facebook-ads");
    expect(refFromSearch("?ref=bad slug!")).toBeNull();
  });
  it("never treats a Meta click ID alone as the dedicated paid link", () => {
    expect(refFromSearch("?fbclid=x")).toBe("facebook-ads");
    expect(refFromSearch("?fbclid=x&utm_medium=paid_social")).toBe("facebook-ads");
    expect(refFromSearch("?ref=facebook-paid&fbclid=x")).toBe("facebook-paid");
  });
  it("keeps old dedicated Meta links working in the new paid channel", () => {
    expect(refFromSearch("?ref=facebook-ads&fbclid=x")).toBe("facebook-paid");
    expect(refFromSearch("?ref=instagram-ads")).toBe("facebook-paid");
    expect(refFromSearch("?ref=tohar&fbclid=x")).toBe("tohar");
  });
  it("keeps historical stored attribution unclassified rather than upgrading it to paid", () => {
    const at = Date.UTC(2026, 11, 23);
    expect(readStoredRef(JSON.stringify({ ref: "facebook-ads", at }), at + 1000)).toBe("facebook-ads");
  });
  it("counts each later link opening but not an immediate duplicate effect", () => {
    expect(shouldCaptureAffiliateVisit("tohar", "", 0, 10_000)).toBe(true);
    expect(shouldCaptureAffiliateVisit("tohar", "tohar", 10_000, 10_500)).toBe(false);
    expect(shouldCaptureAffiliateVisit("tohar", "tohar", 10_000, 11_100)).toBe(true);
    expect(shouldCaptureAffiliateVisit("tiktok", "tohar", 10_000, 10_100)).toBe(true);
    expect(shouldCaptureAffiliateVisit(null, "", 0, 10_000)).toBe(false);
  });
  it("keeps scarf and volumizer links separate for the same affiliate", () => {
    expect(campaignFromSearch("?ref=tohar&utm_content=scarves")).toBe("scarves");
    expect(campaignFromSearch("?ref=tohar&utm_content=volume")).toBe("volume");
    expect(campaignFromSearch("?ref=tohar&utm_content=bad%20slug")).toBeNull();
    expect(shouldCaptureAffiliateVisit("tohar", "tohar", 10_000, 10_100, "volume", "scarves")).toBe(true);
  });
  it("expires a stored category with its affiliate link after 30 days", () => {
    const at = Date.UTC(2026, 0, 1);
    const raw = JSON.stringify({ ref: "tohar", at, campaign: "scarves" });
    expect(readStoredRef(raw, at + 29 * 86_400_000)).toBe("tohar");
    expect(readStoredCampaign(raw, at + 29 * 86_400_000)).toBe("scarves");
    expect(readStoredCampaign(raw, at + 31 * 86_400_000)).toBeNull();
  });
});
