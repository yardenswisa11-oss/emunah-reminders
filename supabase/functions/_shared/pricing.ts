// Pure order-pricing rules shared by the order server and its tests.
// Keep free of Deno / npm imports so it can be unit-tested with vitest.

export const SALE_PRICE = 60;
export const CLUB_PERCENT = 10;

// Launch promo: a flat percentage off every scarf in these categories.
export const LAUNCH_PERCENT = 20;
export const LAUNCH_CATEGORIES = ["מטפחות משולבות", "מטפחות בעיצוב מיוחד", "מטפחות פרימיום"];
/** false = no stacking: the club % applies only to items without the launch discount. */
export const CLUB_STACKS_WITH_LAUNCH = false;

export const BOGO_CATEGORIES = ["מטפחות יומיומיות", "לונגים", "מטפחות מרובעות"];
export function isBogoCategory(types?: string[] | string | null): boolean {
  return (Array.isArray(types) ? types : types ? [types] : []).some((t) => BOGO_CATEGORIES.includes(t));
}

export function isVolumeCategory(types?: string[] | string | null): boolean {
  return (Array.isArray(types) ? types : types ? [types] : []).includes("נפחים");
}

export function isLaunchCategory(types?: string[] | string | null): boolean {
  if (!types) return false;
  const arr = Array.isArray(types) ? types : [types];
  return arr.some((t) => LAUNCH_CATEGORIES.includes(t));
}

/** Launch unit price, rounded to a whole shekel. */
export function launchUnitPrice(price: number): number {
  return Math.round(price * (100 - LAUNCH_PERCENT) / 100);
}

export function isSaleTagged(values?: string[] | null): boolean {
  return (values ?? []).some((t) => typeof t === "string" && t.includes("סייל"));
}

export interface PricedLine {
  unitPrice: number;
  quantity: number;
  isSale: boolean;
  /** in a launch category (ignored for sale items) */
  isLaunch: boolean;
  isVolume?: boolean;
  isBogo?: boolean;
}

export interface DiscountCodeRule {
  percent_off: number | null;
  amount_off: number | null;
  min_order_amount: number | null;
  discount_scope?: string;
}

export interface ShippingRule {
  flat_rate: number;
  free_shipping_threshold: number | null;
}

export interface OrderTotals {
  subtotal: number;
  promoDiscount: number;
  bogoDiscount: number;
  bogoFreeQuantity: number;
  clubDiscount: number;
  codeDiscount: number;
  /** subtotal after the launch promo (stored as orders.subtotal) */
  promoSubtotal: number;
  shipping: number;
  giftAmount: number;
  total: number;
  quantity: number;
  /** false when a discount code was given but the order is below its minimum */
  codeApplies: boolean;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Shared automatic promotions and non-stacking bases for browser and server. */
export function computePromotions(lines: PricedLine[]) {
  const eligible = lines.filter((l) => l.isBogo);
  const bogoFreeQuantity = Math.floor(eligible.reduce((n, l) => n + l.quantity, 0) / 3);
  let remaining = bogoFreeQuantity;
  let bogoDiscount = 0;
  // Count quantities without expanding large order lines into individual objects.
  for (const line of [...eligible].sort((a, b) => a.unitPrice - b.unitPrice)) {
    const free = Math.min(remaining, line.quantity);
    bogoDiscount += free * line.unitPrice;
    remaining -= free;
  }
  const coveredByBogo = (line: PricedLine) => bogoFreeQuantity > 0 && line.isBogo;
  const launch = lines.filter((l) => l.isLaunch && !l.isSale && !coveredByBogo(l));
  const nonLaunch = lines.filter((l) => !(l.isLaunch && !l.isSale) && !coveredByBogo(l));
  const subtotal = round2(lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0));
  const promoDiscount = round2(launch.reduce((s, l) => s + (l.unitPrice - launchUnitPrice(l.unitPrice)) * l.quantity, 0));
  return {
    subtotal, promoDiscount, bogoDiscount: round2(bogoDiscount), bogoFreeQuantity,
    quantity: launch.reduce((n, l) => n + l.quantity, 0),
    promoSubtotal: Math.max(0, round2(subtotal - promoDiscount - bogoDiscount)),
    nonLaunchBase: round2(nonLaunch.reduce((s, l) => s + l.unitPrice * l.quantity, 0)),
    launchBase: round2(launch.reduce((s, l) => s + launchUnitPrice(l.unitPrice) * l.quantity, 0)),
    volumeBase: round2(nonLaunch.filter((l) => l.isVolume).reduce((s, l) => s + l.unitPrice * l.quantity, 0)),
  };
}

/** One coupon base for checkout preview, validation and authoritative orders. */
export function couponSubtotal(nonLaunch: number, launchAfterDiscount: number, scope?: string, volumeSubtotal = 0): number {
  return round2(scope === "launch_and_volume" ? launchAfterDiscount + volumeSubtotal : scope === "launch_only" ? launchAfterDiscount : nonLaunch);
}

/** Value of the items that both the club discount and this coupon scope would discount. */
export function clubCouponOverlap(nonLaunch: number, scope?: string, volumeSubtotal = 0): number {
  return round2(scope === "launch_and_volume" ? volumeSubtotal : scope === "launch_only" ? 0 : nonLaunch);
}

/** No double discount: on items covered by both club and coupon, only the larger saving stays. */
export function withoutDoubleDiscount(clubDiscount: number, codeDiscount: number, overlap: number, codeBase: number) {
  if (clubDiscount <= 0 || codeDiscount <= 0 || overlap <= 0 || codeBase <= 0) return { clubDiscount, codeDiscount };
  const clubPart = Math.min(clubDiscount, round2(overlap * (CLUB_PERCENT / 100)));
  const codePart = Math.min(codeDiscount, round2(codeDiscount * Math.min(1, overlap / codeBase)));
  return clubPart >= codePart
    ? { clubDiscount, codeDiscount: round2(codeDiscount - codePart) }
    : { clubDiscount: round2(clubDiscount - clubPart), codeDiscount };
}

export function computeOrderTotals(input: {
  lines: PricedLine[];
  /** Active member AND no previous non-void order, checked by the order server. */
  isClubMember: boolean;
  discountCode: DiscountCodeRule | null;
  giftCardBalance: number;
  shipping: ShippingRule;
}): OrderTotals {
  const { lines, isClubMember, discountCode, giftCardBalance, shipping } = input;
  const { subtotal, promoDiscount, bogoDiscount, bogoFreeQuantity, quantity, promoSubtotal, nonLaunchBase, launchBase, volumeBase } = computePromotions(lines);
  const clubBase = CLUB_STACKS_WITH_LAUNCH ? nonLaunchBase + launchBase : nonLaunchBase;
  let clubDiscount = isClubMember ? round2(clubBase * (CLUB_PERCENT / 100)) : 0;
  const codeBase = couponSubtotal(nonLaunchBase, launchBase, discountCode?.discount_scope, volumeBase);

  let codeDiscount = 0;
  let codeApplies = true;
  if (discountCode) {
    if (discountCode.min_order_amount && promoSubtotal < Number(discountCode.min_order_amount)) {
      codeApplies = false;
    } else {
      if (discountCode.percent_off) {
        codeDiscount = round2(codeBase * (discountCode.percent_off / 100));
      }
      if (discountCode.amount_off) {
        codeDiscount = Math.max(codeDiscount, Number(discountCode.amount_off));
      }
      codeDiscount = Math.min(codeDiscount, codeBase);
    }
  }

  if (!CLUB_STACKS_WITH_LAUNCH) {
    const overlap = clubCouponOverlap(nonLaunchBase, discountCode?.discount_scope, volumeBase);
    ({ clubDiscount, codeDiscount } = withoutDoubleDiscount(clubDiscount, codeDiscount, overlap, codeBase));
  }

  const subtotalAfterDiscount = Math.max(0, round2(promoSubtotal - clubDiscount - codeDiscount));
  const giftCandidate = Math.min(Math.max(0, giftCardBalance), promoSubtotal);
  const netAfterAll = Math.max(0, subtotalAfterDiscount - giftCandidate);
  const freeShip =
    shipping.free_shipping_threshold != null &&
    shipping.free_shipping_threshold > 0 &&
    netAfterAll >= shipping.free_shipping_threshold;
  const shippingPrice = freeShip ? 0 : shipping.flat_rate;
  const totalBeforeGift = round2(subtotalAfterDiscount + shippingPrice);
  const giftAmount = round2(Math.min(giftCandidate, totalBeforeGift));
  const total = Math.max(0, round2(totalBeforeGift - giftAmount));

  return {
    subtotal,
    promoDiscount,
    bogoDiscount,
    bogoFreeQuantity,
    clubDiscount,
    codeDiscount,
    promoSubtotal,
    shipping: shippingPrice,
    giftAmount,
    total,
    quantity,
    codeApplies,
  };
}
