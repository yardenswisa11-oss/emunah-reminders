/**
 * Shop orders are open: the order is saved unpaid and the owner sends the
 * payment link manually over WhatsApp. Gift cards stay closed until they get
 * the same server flow.
 */
export function canSubmitCheckout(kind: "order" | "gift_card"): boolean {
  return kind === "order";
}

/**
 * An order may be sent only for an email its owner confirmed with a one-time
 * code: `verifiedEmail` is the address the server confirmed for this session.
 */
export function orderEmailVerified(verifiedEmail: string, enteredEmail: string): boolean {
  const entered = enteredEmail.trim().toLowerCase();
  return entered !== "" && verifiedEmail.trim().toLowerCase() === entered;
}
