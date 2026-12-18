import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { signInWithOtp: mocks.send } } }));
import { requestClubAccess, requestCheckoutClubCode, requestFittingClubCode } from "./clubRegistration";

describe("club signup by email", () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.send.mockResolvedValue({ error: null }); });
  it("requests a code for normalized email without joining the club", async () => {
    expect(await requestClubAccess("  Customer@example.com ", true)).toBe("customer@example.com");
    expect(mocks.send).toHaveBeenCalledWith({ email: "customer@example.com", options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/club` } });
  });
  it("does not advance when sending the code fails", async () => {
    mocks.send.mockResolvedValue({ error: new Error("send failed") });
    await expect(requestClubAccess("customer@example.com", true)).rejects.toThrow();
  });
  it("requires mailing consent", async () => {
    await expect(requestClubAccess("customer@example.com", false)).rejects.toThrow();
    expect(mocks.send).not.toHaveBeenCalled();
  });
  it("rejects invalid email", async () => {
    await expect(requestClubAccess("nope", true)).rejects.toThrow();
    expect(mocks.send).not.toHaveBeenCalled();
  });
  it("sends a checkout code without enrolling the shopper or requiring new mailing consent", async () => {
    expect(await requestCheckoutClubCode(" Member@Example.com ")).toBe("member@example.com");
    expect(mocks.send).toHaveBeenCalledWith({ email: "member@example.com", options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/checkout` } });
  });
  it("rejects invalid checkout emails before requesting a code", async () => {
    await expect(requestCheckoutClubCode("invalid")).rejects.toThrow();
    expect(mocks.send).not.toHaveBeenCalled();
  });
  it("keeps fitting verification inside the shop login page", async () => {
    expect(await requestFittingClubCode(" Member@Example.com ")).toBe("member@example.com");
    expect(mocks.send).toHaveBeenCalledWith({ email: "member@example.com", options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/shop-login` } });
  });
});
