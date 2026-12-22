/** A coupon owner outranks link attribution; a single order retains one owner. */
export function resolveOrderAffiliate(couponOwner: string | null, linkOwner: string | null): string | null {
  return couponOwner ?? linkOwner;
}

/** Affiliate coupons still attribute launch-only purchases without extra discount. */
export function acceptsAffiliateCoupon(eligibleSubtotal: number, affiliateId: string | null | undefined): boolean {
  return eligibleSubtotal > 0 || Boolean(affiliateId);
}