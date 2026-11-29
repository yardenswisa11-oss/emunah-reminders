import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ verify: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { verifyOtp: mocks.verify } } }));
import { verifyClubOtp } from "./clubOtp";

describe("checkout member code verification", () => {
  beforeEach(() => vi.resetAllMocks());
  it("verifies the email code without a navigation link", async () => {
    const user = { email: "member@example.com", email_confirmed_at: "2026-11-29T12:00:00Z" };
    mocks.verify.mockResolvedValue({ data: { session: {}, user }, error: null });
    expect(await verifyClubOtp("member@example.com", "123456")).toEqual(user);
    expect(mocks.verify).toHaveBeenCalledWith({ email: "member@example.com", token: "123456", type: "email" });
  });
  it("does not accept an invalid code", async () => {
    mocks.verify.mockResolvedValue({ data: { session: null, user: null }, error: new Error("Invalid code") });
    await expect(verifyClubOtp("member@example.com", "654321")).rejects.toThrow();
  });
  it("requires a verified session before identifying membership", async () => {
    mocks.verify.mockResolvedValue({ data: { session: null, user: { email: "member@example.com" } }, error: null });
    await expect(verifyClubOtp("member@example.com", "123456")).rejects.toThrow();
  });
});