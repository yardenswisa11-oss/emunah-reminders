import { describe, expect, it } from "vitest";
import {
  affiliateCustomRpcPeriod,
  getCustomDateRange,
  getYesterdayInIsrael,
  isIsoDate,
} from "./affiliatePeriods";

describe("affiliate report date ranges", () => {
  it("accepts a valid custom range and encodes it for the statistics functions", () => {
    const range = getCustomDateRange("2026-12-01", "2026-12-03");
    expect(range).toEqual({ from: "2026-12-01", to: "2026-12-03" });
    expect(affiliateCustomRpcPeriod(range!)).toBe(
      "custom:2026-12-01:2026-12-03",
    );
  });
  it("rejects reversed and impossible dates", () => {
    expect(getCustomDateRange("2026-12-03", "2026-12-01")).toBeNull();
    expect(getCustomDateRange("2026-02-30", "2026-03-01")).toBeNull();
    expect(isIsoDate("30/12/2026")).toBe(false);
  });
  it("calculates yesterday on the Israel calendar", () => {
    expect(getYesterdayInIsrael(new Date("2026-12-30T22:30:00Z"))).toBe(
      "2026-12-30",
    );
    expect(getYesterdayInIsrael(new Date("2026-12-30T12:00:00Z"))).toBe(
      "2026-12-29",
    );
  });
});
