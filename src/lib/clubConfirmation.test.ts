import { describe, expect, it, vi } from "vitest";
import { clubMembershipSchema, confirmMembershipEmail, requireActiveClubMembership, requireVerifiedClubEmail, requireClubEmailCode } from "./clubConfirmation";

const membership = { id: "2c6c136a-d68d-4e72-a128-72bbb22a0013", alreadyMember: false, mailingConsent: true, welcomeSent: false };
describe("club confirmation emails", () => {
  it("rejects old automatically confirmed password accounts without mailbox proof", () => {
    expect(() => requireClubEmailCode({ amr: [{ method: "password" }] })).toThrow();
  });
  it("rejects missing or malformed mailbox proof", () => {
    for (const amr of [undefined, null, "otp", [{ method: "recovery" }], [null], ["otp"]]) {
      expect(() => requireClubEmailCode({ amr })).toThrow();
    }
  });
  it("accepts a signed authentication claim from an email code", () => {
    expect(() => requireClubEmailCode({ amr: [{ method: "otp", timestamp: 1797355920 }] })).not.toThrow();
  });
  it("refuses club registration before email verification", () => {
    expect(() => requireVerifiedClubEmail(null, "member@example.com")).toThrow();
    expect(() => requireVerifiedClubEmail({ email: "member@example.com" }, "member@example.com")).toThrow();
  });
  it("refuses registering another email using a confirmed session", () => {
    expect(() => requireVerifiedClubEmail({ email: "owner@example.com", email_confirmed_at: "2026-12-02T16:00:00Z" }, "other@example.com")).toThrow();
  });
  it("allows only the confirmed matching email", () => {
    expect(() => requireVerifiedClubEmail({ email: "Member@Example.com", email_confirmed_at: "2026-12-02T16:00:00Z" }, "member@example.com")).not.toThrow();
  });
  it("rejects removed subscribers before signup success or welcome sending", () => {
    expect(() => requireActiveClubMembership({ unsubscribed_at: "2026-11-29T11:44:10.322Z" })).toThrow();
  });
  it("rejects missing membership records", () => {
    expect(() => requireActiveClubMembership(null)).toThrow();
  });
  it("allows an active membership", () => {
    expect(() => requireActiveClubMembership({ unsubscribed_at: null })).not.toThrow();
  });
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