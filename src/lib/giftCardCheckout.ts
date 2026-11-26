// Gift card details travel from the gift card page to the checkout page in
// sessionStorage only (no card data). The server re-validates everything.
export type PendingGiftCard = {
  amount: number;
  sender_name: string;
  sender_phone: string;
  sender_email?: string;
  recipient_name: string;
  recipient_email: string;
  message?: string;
  delivery_date?: string;
};
const KEY = "pending_gift_card_v1";
export function savePendingGiftCard(g: PendingGiftCard) {
  try { sessionStorage.setItem(KEY, JSON.stringify(g)); } catch { /* ignore */ }
}
export function loadPendingGiftCard(): PendingGiftCard | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const g = JSON.parse(raw) as PendingGiftCard;
    return typeof g?.amount === "number" && g.recipient_email ? g : null;
  } catch { return null; }
}
export function clearPendingGiftCard() {
  try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
}
