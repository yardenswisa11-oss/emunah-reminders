import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ otp: vi.fn(), user: vi.fn(), rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { signInWithOtp: mocks.otp, getUser: mocks.user }, rpc: mocks.rpc } }));
import { requestClubAccess, completeClubRegistration } from "./clubRegistration";

describe("email-only shop club registration", () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.otp.mockResolvedValue({ error: null }); mocks.rpc.mockResolvedValue({ error: null }); });
  it("registers with only email and returns to the shop club, not reminders signup", async () => {
    await requestClubAccess("  Customer@example.com ");
    expect(mocks.otp).toHaveBeenCalledWith({ email: "customer@example.com", options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/club` } });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("does not grant membership before email ownership is verified", async () => {
    mocks.user.mockResolvedValue({ data: { user: { email: "customer@example.com", email_confirmed_at: null } }, error: null });
    await expect(completeClubRegistration()).rejects.toThrow();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("completes membership for the verified signed-in email", async () => {
    mocks.user.mockResolvedValue({ data: { user: { email: "customer@example.com", email_confirmed_at: "2026-11-24T18:04:00Z" } }, error: null });
    await completeClubRegistration();
    expect(mocks.rpc).toHaveBeenCalledWith("join_club", { _email: "customer@example.com", _source: "shop-email" });
  });
  it("rejects invalid email without contacting auth", async () => {
    await expect(requestClubAccess("not-an-email")).rejects.toThrow();
    expect(mocks.otp).not.toHaveBeenCalled();
  });
});