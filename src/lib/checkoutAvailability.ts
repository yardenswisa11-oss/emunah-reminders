/**
 * Shop orders are open: the order is saved unpaid and the owner sends the
 * payment link manually over WhatsApp. Gift cards stay closed until they get
 * the same server flow.
 */
export function canSubmitCheckout(kind: "order" | "gift_card"): boolean {
  return kind === "order";
}
