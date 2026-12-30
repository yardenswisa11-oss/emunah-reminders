import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Exercise the actual statistics SQL against isolated fixtures: no shop orders,
// payments, inventory or permissions are changed by these tests.
const migration = readdirSync("drizzle/migrations").filter((name) => name.endsWith(".sql")).sort().reverse()
  .map((name) => readFileSync(`drizzle/migrations/${name}`, "utf8"))
  .find((sql) => sql.includes("FUNCTION public.affiliate_stats(_period text DEFAULT 'all')"));
const expression = migration?.match(/round\(\(SELECT coalesce\(sum\(o\.total-o\.shipping\),0\).*?a\.commission_percent\/100,2\)/s)?.[0];

function commission(rows: string, cutoff = "NULL", periodStart = "NULL", periodEnd = "NULL"): number {
  if (!expression) throw new Error("Statistics commission SQL not found");
  const sql = `WITH affiliates AS (SELECT 'tohar' AS id, 5 AS commission_percent, ${cutoff}::TIMESTAMP AS stats_reset_at, ${periodStart}::TIMESTAMP AS period_start, ${periodEnd}::TIMESTAMP AS period_end),
    orders(id,affiliate_id,total,shipping,payment_status,fulfillment_status,created_at) AS (VALUES ${rows})
    SELECT ${expression} AS commission FROM affiliates a`;
  const output = execFileSync("duckdb", [":memory:", "-json", "-c", sql], { encoding: "utf8" });
  return Number(JSON.parse(output)[0]?.commission);
}

describe("TOHAR automatic 5% commission (actual statistics SQL)", () => {
  it("counts a manually paid order only after payment and never twice", () => {
    const row = "('1','tohar',177,25,'STATUS','unfulfilled',TIMESTAMP '2026-12-22')";
    expect(commission(row.replace("STATUS", "pending"))).toBe(0);
    expect(commission(row.replace("STATUS", "paid"))).toBe(7.6);
    expect(commission(row.replace("STATUS", "paid"))).toBe(7.6);
    expect(commission(row.replace("STATUS", "refunded"))).toBe(0);
  });
  it("uses the paid total after discounts excluding shipping", () => {
    expect(commission("('1','tohar',177,25,'paid','pending',TIMESTAMP '2026-12-22')")).toBe(7.6);
  });
  it("excludes pending, cancelled and refunded orders and other affiliates", () => {
    expect(commission(`('1','tohar',125,25,'paid','pending',TIMESTAMP '2026-12-22'),
      ('2','tohar',125,25,'pending','pending',TIMESTAMP '2026-12-22'),
      ('3','tohar',125,25,'paid','cancelled',TIMESTAMP '2026-12-22'),
      ('4','tohar',125,25,'refunded','pending',TIMESTAMP '2026-12-22'),
      ('5','other',125,25,'paid','pending',TIMESTAMP '2026-12-22')`)).toBe(5);
  });
  it("applies the reset cutoff and counts each attributed order once", () => {
    expect(commission(`('1','tohar',125,25,'paid','pending',TIMESTAMP '2026-12-20'),
      ('2','tohar',225,25,'paid','pending',TIMESTAMP '2026-12-22')`, "'2026-12-21'")).toBe(10);
  });
  it("starts a seven-day report on 16 December when today is 22 December", () => {
    expect(commission(`('before','tohar',125,25,'paid','pending',TIMESTAMP '2026-12-15'),
      ('first','tohar',125,25,'paid','pending',TIMESTAMP '2026-12-16'),
      ('latest','tohar',125,25,'paid','pending',TIMESTAMP '2026-12-22')`, "NULL", "'2026-12-16'")).toBe(10);
  });
  it("keeps the manual reset cutoff when a longer period is selected", () => {
    expect(commission(`('before','tohar',125,25,'paid','pending',TIMESTAMP '2026-12-20'),
      ('after','tohar',125,25,'paid','pending',TIMESTAMP '2026-12-22')`, "'2026-12-21'", "'2026-12-01'")).toBe(5);
  });
  it("excludes orders on and after the exclusive custom-range end", () => {
    expect(commission(`('first','tohar',125,25,'paid','pending',TIMESTAMP '2026-12-01'),
      ('last','tohar',125,25,'paid','pending',TIMESTAMP '2026-12-02'),
      ('outside','tohar',125,25,'paid','pending',TIMESTAMP '2026-12-03')`, "NULL", "'2026-12-01'", "'2026-12-03'")).toBe(10);
  });
});
