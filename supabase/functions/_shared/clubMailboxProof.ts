// Call only with user/claims returned by the authentication service, never
// decoded tokens or browser-supplied metadata.
export function hasClubMailboxProof(
  user: { id: string; email?: string; email_confirmed_at?: string } | null,
  claims: { sub?: string; email?: unknown; amr?: unknown } | null,
  email: string,
): boolean {
  const normalized = email.trim().toLowerCase();
  return !!normalized && !!user?.email_confirmed_at && claims?.sub === user.id
    && user.email?.trim().toLowerCase() === normalized
    && typeof claims.email === "string" && claims.email.trim().toLowerCase() === normalized
    && Array.isArray(claims.amr) && claims.amr.some((entry: unknown) =>
      typeof entry === "object" && entry !== null && "method" in entry && entry.method === "otp");
}