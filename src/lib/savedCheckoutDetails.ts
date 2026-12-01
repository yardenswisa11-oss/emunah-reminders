// Remembers a shopper's own checkout details on her own device only, so a
// returning customer gets the whole form filled. Never fetched from the server
// by email: an email alone must not reveal anyone's phone or home address.
const KEY = "shop_checkout_details";

export type SavedCheckoutDetails = { email: string; name: string; phone: string; address: string; city: string; zip: string };
type Store = Pick<Storage, "getItem" | "setItem">;

const norm = (email: string) => email.trim().toLowerCase();

export function saveCheckoutDetails(store: Store, d: SavedCheckoutDetails): void {
  try {
    store.setItem(KEY, JSON.stringify({
      email: norm(d.email), name: d.name.trim(), phone: d.phone.trim(),
      address: d.address.trim(), city: d.city.trim(), zip: d.zip.trim(),
    }));
  } catch { /* storage unavailable */ }
}

/** Details saved on this device, only when they belong to the entered email. */
export function loadCheckoutDetailsFor(store: Store, email: string): SavedCheckoutDetails | null {
  try {
    const saved = JSON.parse(store.getItem(KEY) ?? "null") as Partial<SavedCheckoutDetails> | null;
    if (!saved || typeof saved.email !== "string" || !norm(email) || saved.email !== norm(email)) return null;
    const text = (v: unknown) => (typeof v === "string" ? v : "");
    return { email: saved.email, name: text(saved.name), phone: text(saved.phone), address: text(saved.address), city: text(saved.city), zip: text(saved.zip) };
  } catch {
    return null;
  }
}
