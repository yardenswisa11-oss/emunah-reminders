import { z } from "zod";

export const clubMembershipSchema = z.object({
  id: z.string().uuid(), alreadyMember: z.boolean(), mailingConsent: z.boolean(), welcomeSent: z.boolean(),
});
export type ClubMembership = z.infer<typeof clubMembershipSchema>;

export function requireVerifiedClubEmail(user: { email?: string; email_confirmed_at?: string } | null, email: string) {
  if (!user?.email_confirmed_at || user.email?.trim().toLowerCase() !== email.trim().toLowerCase()) {
    throw new Error("יש לאמת את המייל בקוד לפני ההצטרפות למועדון.");
  }
}

// Only server-verified authentication claims are accepted here, never user metadata.
export function requireClubEmailCode(claims: { amr?: unknown }) {
  if (!Array.isArray(claims.amr) || !claims.amr.some((entry: unknown) =>
    typeof entry === "object" && entry !== null && "method" in entry && entry.method === "otp")) {
    throw new Error("יש לאמת את המייל בקוד לפני ההצטרפות למועדון.");
  }
}

export function requireActiveClubMembership(subscriber: { unsubscribed_at: string | null } | null) {
  if (!subscriber || subscriber.unsubscribed_at !== null) {
    throw new Error("לא ניתן להשלים את ההצטרפות דרך הטופס. לחזרה למועדון, פני אלינו.");
  }
}

export async function confirmMembershipEmail(
  membership: ClubMembership,
  send: () => Promise<{ sent: boolean }>,
  markSent: () => Promise<void>,
) {
  if (membership.welcomeSent) return "already-sent" as const;
  try {
    const result = await send();
    if (!result.sent) return "suppressed" as const;
    await markSent();
    return "sent" as const;
  } catch (error) {
    console.error("Club confirmation send failed", error instanceof Error ? error.message : "Unknown sending failure");
    return "failed" as const;
  }
}