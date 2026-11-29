import { describe, expect, it, vi } from "vitest";
import { clubMembershipSchema, confirmMembershipEmail } from "./clubConfirmation";

const membership = { id: "2c6c136a-d68d-4e72-a128-72bbb22a0013", alreadyMember: false, mailingConsent: true, welcomeSent: false };
describe("club confirmation emails", () => {
  it("discards legacy coupon data from the welcome membership payload", () => {
    const parsed = clubMembershipSchema.parse({ ...membership, coupon: "CLUB-1A2B3C4D" });
    expect(parsed).toEqual(membership);
    expect(parsed).not.toHaveProperty("coupon");
  });
  it("sends confirmation after completed registration and records success", async () => {
    const send = vi.fn().mockResolvedValue({ sent: true });
    const mark = vi.fn().mockResolvedValue(undefined);
    expect(await confirmMembershipEmail(membership, send, mark)).toBe("sent");
    expect(send).toHaveBeenCalledTimes(1);
    expect(mark).toHaveBeenCalledTimes(1);
  });
  it("never resends the confirmation when already sent", async () => {
    const send = vi.fn();
    const mark = vi.fn();
    expect(await confirmMembershipEmail({ ...membership, welcomeSent: true, alreadyMember: true }, send, mark)).toBe("already-sent");
    expect(send).not.toHaveBeenCalled();
  });
  it("respects suppression without marking the mail as sent", async () => {
    const mark = vi.fn();
    expect(await confirmMembershipEmail(membership, async () => ({ sent: false }), mark)).toBe("suppressed");
    expect(mark).not.toHaveBeenCalled();
  });
});