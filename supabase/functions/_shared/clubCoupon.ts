// A personal club coupon works only when the order's email is the owner's club email.
export function mayUseClubCoupon(code: string, ownerEmail: string | null | undefined, ownerIsMember: boolean, checkoutEmail?: string | null): boolean {
  if (code.toUpperCase() === "WELCOME10") return false;
  if (!ownerEmail) return !code.toUpperCase().startsWith("CLUB-");
  return ownerIsMember && !!checkoutEmail && checkoutEmail.trim().toLowerCase() === ownerEmail;
}
