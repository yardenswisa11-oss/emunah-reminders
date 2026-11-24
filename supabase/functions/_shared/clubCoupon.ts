export function mayUseClubCoupon(code: string, ownerEmail: string | null | undefined, verifiedEmail: string | null, isMember: boolean, checkoutEmail?: string): boolean {
  if (code.toUpperCase() === "WELCOME10") return false;
  if (!ownerEmail) return !code.toUpperCase().startsWith("CLUB-");
  return isMember && verifiedEmail === ownerEmail && (checkoutEmail === undefined || checkoutEmail.toLowerCase() === ownerEmail);
}