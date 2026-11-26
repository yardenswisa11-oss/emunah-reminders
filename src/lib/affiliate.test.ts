import { describe, it, expect } from "vitest";
import { readStoredRef, refFromSearch } from "./affiliate";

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
});
