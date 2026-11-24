import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ otp: vi.fn(), user: vi.fn(), rpc: vi.fn(), register: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { signInWithOtp: mocks.otp, getUser: mocks.user }, rpc: mocks.rpc } }));
vi.mock("./club.functions", () => ({ registerClub: mocks.register }));
import { requestClubAccess } from "./clubRegistration";

describe("email-only shop club registration", () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.user.mockResolvedValue({ data: { user: null } }); mocks.otp.mockResolvedValue({ error: null }); mocks.rpc.mockResolvedValue({ error: null }); });
  it("registers with only email and returns to the shop club, not reminders signup", async () => {
    await requestClubAccess("  Customer@example.com ", true);
    expect(mocks.otp).toHaveBeenCalledWith({ email: "customer@example.com", options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/club?mailing=yes` } });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("rejects invalid email without contacting auth", async () => {
    await expect(requestClubAccess("not-an-email")).rejects.toThrow();
    expect(mocks.otp).not.toHaveBeenCalled();
  });
  it("carries explicitly approved mailing consent through email verification", async () => {
    await requestClubAccess("customer@example.com", true);
    expect(mocks.otp).toHaveBeenCalledWith({ email: "customer@example.com", options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/club?mailing=yes` } });
  });
  it("recognizes an existing member's own verified email without sending another link", async () => {
    mocks.user.mockResolvedValue({ data: { user: { email: "customer@example.com", email_confirmed_at: "2026-11-24T18:00:00Z" } } });
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    expect(await requestClubAccess(" Customer@Example.com ")).toBe("already-member");
    expect(mocks.rpc).toHaveBeenCalledWith("am_i_club_member");
    expect(mocks.otp).not.toHaveBeenCalled();
  });
  it("never looks up membership for someone else's typed email", async () => {
    mocks.user.mockResolvedValue({ data: { user: { email: "owner@example.com", email_confirmed_at: "2026-11-24T18:00:00Z" } } });
    expect(await requestClubAccess("customer@example.com", true)).toBe("verification-sent");
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.otp).toHaveBeenCalledTimes(1);
  });
  it("requires verification when the current email is unconfirmed", async () => {
    mocks.user.mockResolvedValue({ data: { user: { email: "customer@example.com", email_confirmed_at: null } } });
    expect(await requestClubAccess("customer@example.com", true)).toBe("verification-sent");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("requires explicit true mailing consent before a new signup request", async () => {
    await expect(requestClubAccess("customer@example.com", false)).rejects.toThrow();
    expect(mocks.otp).not.toHaveBeenCalled();
  });
  it("completes signup immediately for the user's own already-verified email with consent", async () => {
    mocks.user.mockResolvedValue({ data: { user: { email: "customer@example.com", email_confirmed_at: "2026-11-24T18:00:00Z" } } });
    mocks.rpc.mockResolvedValue({ data: false, error: null });
    mocks.register.mockResolvedValue({ coupon: "CLUB-PERSONAL" });
    expect(await requestClubAccess("customer@example.com", true)).toBe("joined-member");
    expect(mocks.register).toHaveBeenCalledWith({ data: { mailingConsent: true } });
    expect(mocks.otp).not.toHaveBeenCalled();
  });
});