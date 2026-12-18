import { describe, expect, it, vi } from "vitest";
import { clubTryOnSchema, fittingQuotaKey, publicTryOnSchema, requireFittingMailboxOwner, reserveFitting, resetFittingAsAdmin, runClubTryOn, runPublicTryOn, tryOnDay, type FittingServices, FITTING_DELIVERED, FITTING_RETRY, FITTING_STARTED } from "./virtualTryOn";

const input = { userImage: "data:image/png;base64,aGVsbG8=", productId: "00000000-0000-4000-8000-000000000001", tyingStyle: "classic" as const };
const result = { image: "data:image/png;base64,aGVsbG8=", recommendation: "מתאים", remaining: 0 };
const services = (): FittingServices => ({
  findProduct: vi.fn().mockResolvedValue({ title: "מטפחת", categories: [], image: "https://example.com/scarf.jpg" }),
  reserve: vi.fn().mockResolvedValue(true),
  generate: vi.fn().mockResolvedValue(result),
});

describe("public virtual fitting", () => {
  it("allows one fitting per email per day without sharing another email's usage", async () => {
    const used = new Set<string>();
    const deps = services();
    const run = async (email: string, now = new Date("2026-12-02T12:00:00Z")) => {
      const bucket = `${await fittingQuotaKey(email)}:${tryOnDay(now)}`;
      return runClubTryOn(clubTryOnSchema.parse({ ...input, email }), {
        ...deps,
        isEligible: async () => true,
        reserve: async () => {
          if (used.has(bucket)) return false;
          used.add(bucket);
          return true;
        },
      });
    };
    await expect(run("first@example.com")).resolves.toEqual(result);
    await expect(run("second@example.com")).resolves.toEqual(result);
    await expect(run("  FIRST@Example.com ")).rejects.toThrow("המדידה היומית");
    expect(deps.generate).toHaveBeenCalledTimes(2);
    await expect(run("first@example.com", new Date("2026-12-02T22:00:00Z"))).resolves.toEqual(result);
    expect(deps.generate).toHaveBeenCalledTimes(3);
  });
  it("derives a stable opaque quota identifier from normalized email", async () => {
    const key = await fittingQuotaKey("first@example.com");
    expect(key).toMatch(/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/);
    expect(await fittingQuotaKey(" FIRST@EXAMPLE.COM ")).toBe(key);
    expect(await fittingQuotaKey("second@example.com")).not.toBe(key);
  });
  it("runs the fitting flow only after the protected handler confirms eligibility", async () => {
    const deps = services();
    const isEligible = vi.fn().mockResolvedValue(true);
    const data = clubTryOnSchema.parse({ ...input, email: "  Member@Example.com " });
    await expect(runClubTryOn(data, { ...deps, isEligible })).resolves.toEqual(result);
    expect(isEligible).toHaveBeenCalledWith("member@example.com");
    expect(deps.generate).toHaveBeenCalledTimes(1);
    expect(deps.reserve).toHaveBeenCalledTimes(1);
  });
  it("rejects a nonmember before product lookup, quota reservation or AI", async () => {
    const deps = services();
    await expect(runClubTryOn({ ...input, email: "nonmember@example.com" }, {
      ...deps, isEligible: vi.fn().mockResolvedValue(false),
    })).rejects.toThrow();
    expect(deps.findProduct).not.toHaveBeenCalled();
    expect(deps.reserve).not.toHaveBeenCalled();
    expect(deps.generate).not.toHaveBeenCalled();
  });
  it("requires a valid email at the generation boundary", () => {
    expect(clubTryOnSchema.safeParse(input).success).toBe(false);
    expect(clubTryOnSchema.safeParse({ ...input, email: "not-an-email" }).success).toBe(false);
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
  it("gives one retry when the picture never arrived, and none once it was received", async () => {
    let row: number | null = null;
    const store = {
      start: async () => { if (row !== null) return false; row = FITTING_STARTED; return true; },
      claimRetry: async () => { if (row !== FITTING_STARTED) return false; row = FITTING_RETRY; return true; },
    };
    expect(await reserveFitting(store)).toBe("first");
    expect(await reserveFitting(store)).toBe("retry"); // connection dropped, nothing confirmed
    expect(await reserveFitting(store)).toBeNull();
    row = null;
    expect(await reserveFitting(store)).toBe("first");
    row = FITTING_DELIVERED; // browser confirmed the picture
    expect(await reserveFitting(store)).toBeNull();
  });
  it("lets only an admin reset a fitting, and frees the day for that email", async () => {
    let used = true;
    const clear = vi.fn(async () => { const had = used; used = false; return had; });
    await expect(resetFittingAsAdmin({ isAdmin: async () => false, clear })).rejects.toThrow("אין הרשאה");
    expect(clear).not.toHaveBeenCalled();
    expect(used).toBe(true);
    expect(await resetFittingAsAdmin({ isAdmin: async () => true, clear })).toBe(true);
    expect(used).toBe(false);
    expect(await resetFittingAsAdmin({ isAdmin: async () => true, clear })).toBe(false);
  });
});

describe("fitting mailbox ownership", () => {
  const user = { id: "member", email: "member@example.com", email_confirmed_at: "2026-12-18" };
  const claims = { sub: user.id, email: user.email, amr: [{ method: "otp" }] };
  it("allows the code-verified owner to use their own normalized email", () => {
    expect(() => requireFittingMailboxOwner(user, claims, " Member@Example.com ")).not.toThrow();
  });
  it("refuses to spend another member's fitting allowance", () => {
    expect(() => requireFittingMailboxOwner(user, claims, "other@example.com")).toThrow("יש לאמת את המייל");
  });
  it("refuses missing or unverified authentication", () => {
    expect(() => requireFittingMailboxOwner(null, null, user.email)).toThrow("יש לאמת את המייל");
    expect(() => requireFittingMailboxOwner({ ...user, email_confirmed_at: "" }, claims, user.email)).toThrow("יש לאמת את המייל");
  });
  it("does not treat a password session or mismatched claims as mailbox proof", () => {
    expect(() => requireFittingMailboxOwner(user, { ...claims, amr: [{ method: "password" }] }, user.email)).toThrow("יש לאמת את המייל");
    expect(() => requireFittingMailboxOwner(user, { ...claims, sub: "other" }, user.email)).toThrow("יש לאמת את המייל");
  });
});
