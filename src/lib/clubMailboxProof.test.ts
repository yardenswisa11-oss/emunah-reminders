import { describe, expect, it } from "vitest";
import { hasClubMailboxProof } from "../../supabase/functions/_shared/clubMailboxProof";

describe("mailbox proof required for checkout club benefits", () => {
  const user = { id: "member", email: "member@example.com", email_confirmed_at: "2026-12-15" };
  const claims = { sub: "member", email: user.email, amr: [{ method: "otp" }] };
  it("requires verification rather than a submitted email alone", () => {
    expect(hasClubMailboxProof(null, null, user.email)).toBe(false);
  });
  it("accepts the code-verified owner with normalized email", () => {
    expect(hasClubMailboxProof(user, claims, " Member@Example.com ")).toBe(true);
  });
  it("refuses a different member email even after verifying another mailbox", () => {
    expect(hasClubMailboxProof(user, claims, "other@example.com")).toBe(false);
  });
  it("does not accept historical password confirmation as code verification", () => {
    expect(hasClubMailboxProof(user, { ...claims, amr: [{ method: "password" }] }, user.email)).toBe(false);
  });
  it("requires the verified claims and user to belong to the same identity", () => {
    expect(hasClubMailboxProof(user, { ...claims, sub: "other" }, user.email)).toBe(false);
    expect(hasClubMailboxProof(user, { ...claims, email: "other@example.com" }, user.email)).toBe(false);
  });
  it("does not treat user metadata or an unconfirmed mailbox as proof", () => {
    expect(hasClubMailboxProof(user, { sub: user.id, email: user.email }, user.email)).toBe(false);
    expect(hasClubMailboxProof({ ...user, email_confirmed_at: "" }, claims, user.email)).toBe(false);
  });
});