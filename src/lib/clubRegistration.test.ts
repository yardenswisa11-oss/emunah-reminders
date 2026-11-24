import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ otp: vi.fn(), user: vi.fn(), rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { signInWithOtp: mocks.otp, getUser: mocks.user }, rpc: mocks.rpc } }));
import { requestClubAccess } from "./clubRegistration";

describe("email-only shop club registration", () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.otp.mockResolvedValue({ error: null }); mocks.rpc.mockResolvedValue({ error: null }); });
  it("registers with only email and returns to the shop club, not reminders signup", async () => {
    await requestClubAccess("  Customer@example.com ");
    expect(mocks.otp).toHaveBeenCalledWith({ email: "customer@example.com", options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/club?mailing=no` } });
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
});