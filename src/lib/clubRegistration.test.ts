import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ join: vi.fn() }));
vi.mock("./clubJoin.functions", () => ({ joinClubByEmail: mocks.join }));
import { requestClubAccess } from "./clubRegistration";

describe("club signup by email", () => {
  beforeEach(() => { vi.resetAllMocks(); mocks.join.mockResolvedValue({ alreadyMember: false }); });
  it("joins with normalized email and consent", async () => {
    expect(await requestClubAccess("  Customer@example.com ", true)).toBe("joined-member");
    expect(mocks.join).toHaveBeenCalledWith({ data: { email: "customer@example.com", mailingConsent: true } });
  });
  it("tells an existing member she is already registered", async () => {
    mocks.join.mockResolvedValue({ alreadyMember: true });
    expect(await requestClubAccess("customer@example.com", true)).toBe("already-member");
  });
  it("does not report a removed member as successfully rejoined", async () => {
    mocks.join.mockRejectedValue(new Error("Club signup unavailable"));
    await expect(requestClubAccess("info.easytosign@gmail.com", true)).rejects.toThrow();
  });
  it("requires mailing consent", async () => {
    await expect(requestClubAccess("customer@example.com", false)).rejects.toThrow();
    expect(mocks.join).not.toHaveBeenCalled();
  });
  it("rejects invalid email", async () => {
    await expect(requestClubAccess("nope", true)).rejects.toThrow();
    expect(mocks.join).not.toHaveBeenCalled();
  });
});
