import { describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";

// Supply a real, confirmed test session without an OTP authentication method.
// This read-only check creates no orders, members or auth accounts.
const token = process.env["TEST_UNPROVEN_AUTH_TOKEN"];
const url = process.env["SUPABASE_URL"];
const key = process.env["SUPABASE_PUBLISHABLE_KEY"];

describe.skipIf(!token || !url || !key)("saved checkout mailbox proof", () => {
  it("returns no private details to a confirmed account without email-code proof", async () => {
    if (!token || !url || !key) throw new Error("Missing test session");
    const client = createClient(url, key, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: identity, error: identityError } = await client.auth.getUser(token);
    expect(identityError).toBeNull();
    expect(identity.user?.email_confirmed_at).toBeTruthy();
    const { data: proof, error: proofError } = await client.auth.getClaims(token);
    expect(proofError).toBeNull();
    expect(proof?.claims.amr?.some((entry) => typeof entry === "object" && entry.method === "otp")).not.toBe(true);
    const { data, error } = await client.rpc("get_club_member_checkout_details", {
      _email: identity.user?.email,
    });
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });
});