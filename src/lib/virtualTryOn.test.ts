import { describe, expect, it, vi } from "vitest";
import { publicTryOnSchema, runPublicTryOn, tryOnDay, type FittingServices } from "./virtualTryOn";

const input = { userImage: "data:image/png;base64,aGVsbG8=", productId: "00000000-0000-4000-8000-000000000001", tyingStyle: "classic" as const };
const result = { image: "data:image/png;base64,aGVsbG8=", recommendation: "מתאים", remaining: 0 };
const services = (): FittingServices => ({
  findProduct: vi.fn().mockResolvedValue({ title: "מטפחת", categories: [], image: "https://example.com/scarf.jpg" }),
  reserve: vi.fn().mockResolvedValue(true),
  generate: vi.fn().mockResolvedValue(result),
});

describe("public virtual fitting", () => {
  it("generates for a visitor with no account, email or membership", async () => {
    const deps = services();
    await expect(runPublicTryOn(publicTryOnSchema.parse(input), deps)).resolves.toEqual(result);
    expect(deps.generate).toHaveBeenCalledTimes(1);
    expect(deps.reserve).toHaveBeenCalledTimes(1);
  });
  it("preserves the one-generation daily limit without calling AI again", async () => {
    const deps = services();
    deps.reserve = vi.fn().mockResolvedValueOnce(true).mockResolvedValue(false);
    await runPublicTryOn(input, deps);
    await expect(runPublicTryOn(input, deps)).rejects.toThrow("המדידה היומית");
    expect(deps.generate).toHaveBeenCalledTimes(1);
  });
  it("refuses unavailable catalog products before reserving or generating", async () => {
    const deps = services(); deps.findProduct = vi.fn().mockResolvedValue(null);
    await expect(runPublicTryOn(input, deps)).rejects.toThrow("לא זמינה");
    expect(deps.reserve).not.toHaveBeenCalled();
    expect(deps.generate).not.toHaveBeenCalled();
  });
  it("uses the Jerusalem calendar day, including midnight and summer time", () => {
    expect(tryOnDay(new Date("2026-12-02T21:59:59Z"))).toBe("2026-12-02");
    expect(tryOnDay(new Date("2026-12-02T22:00:00Z"))).toBe("2026-12-03");
    expect(tryOnDay(new Date("2026-07-01T21:00:00Z"))).toBe("2026-07-02");
  });
  it("rejects remote customer images, arbitrary prompts and invalid styles", () => {
    expect(publicTryOnSchema.safeParse({ ...input, userImage: "http://localhost/private" }).success).toBe(false);
    expect(publicTryOnSchema.safeParse({ ...input, tyingInstructions: "arbitrary prompt" }).success).toBe(false);
    expect(publicTryOnSchema.safeParse({ ...input, tyingStyle: "unknown" }).success).toBe(false);
    expect(publicTryOnSchema.safeParse({ ...input, productId: "unknown" }).success).toBe(false);
  });
  it("rejects photos over the existing 4 MB limit", () => {
    const userImage = "data:image/png;base64," + "A".repeat(Math.ceil((4 * 1024 * 1024 + 1) / 3) * 4);
    expect(publicTryOnSchema.safeParse({ ...input, userImage }).success).toBe(false);
  });
});