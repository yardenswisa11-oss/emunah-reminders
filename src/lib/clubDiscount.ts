import { z } from "zod";

export const clubDiscountEmailSchema = z.string().trim().toLowerCase().email().max(255);

// Eligibility is a promotion, never proof of identity or access to saved details.
export function mayReceiveFirstClubDiscount(isActiveMember: boolean, hasPreviousOrder: boolean): boolean {
  return isActiveMember && !hasPreviousOrder;
}