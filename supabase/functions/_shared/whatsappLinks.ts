// WhatsApp click-to-chat links for the manual payment flow. Pure and shared by
// the order server (owner email) and the shop (order-received screen).
export const OWNER_WHATSAPP = '972539419361'

/** Israeli local numbers (05X...) become international; null when unusable. */
export function toWhatsappNumber(phone: string): string | null {
  let d = String(phone ?? '').replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  if (d.startsWith('9720')) d = `972${d.slice(4)}`
  else if (d.startsWith('0')) d = `972${d.slice(1)}`
  return d.length >= 11 && d.length <= 15 ? d : null
}

export function whatsappLink(number: string, text: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`
}

export type OrderSummary = {
  orderNumber: string; customerName: string; customerPhone: string; total: number
  items?: { title: string; variantTitle?: string | null; quantity: number }[]
  address?: string
}

const itemLines = (o: OrderSummary) => (o.items ?? [])
  .map((it) => `• ${it.title}${it.variantTitle && it.variantTitle !== 'Default' ? ` (${it.variantTitle})` : ''} × ${it.quantity}`)
  .join('\n')

/** Message the owner sends to the customer; she adds the payment link at the end. */
export function paymentRequestText(o: OrderSummary): string {
  return `היי ${o.customerName} 💛\nתודה על ההזמנה #${o.orderNumber} בבאמונה שלמה.\nסה"כ לתשלום: ₪${o.total.toFixed(2)}\nקישור לתשלום מאובטח: `
}

/** Link in the owner's email: opens a chat with the customer. Null if the phone is unusable. */
export function ownerToCustomerLink(o: OrderSummary): string | null {
  const n = toWhatsappNumber(o.customerPhone)
  return n ? whatsappLink(n, paymentRequestText(o)) : null
}

/** Message the customer sends to the owner right after ordering. */
export function customerOrderText(o: OrderSummary): string {
  const items = itemLines(o)
  return [
    `היי, ביצעתי הזמנה #${o.orderNumber} באתר באמונה שלמה 💛`,
    `שם: ${o.customerName}`,
    `טלפון: ${o.customerPhone}`,
    o.address ? `כתובת: ${o.address}` : null,
    items ? `פריטים:\n${items}` : null,
    `סה"כ לתשלום: ₪${o.total.toFixed(2)}`,
    'אשמח לקבל קישור לתשלום 🙏',
  ].filter(Boolean).join('\n')
}

export function customerToOwnerLink(o: OrderSummary): string {
  return whatsappLink(OWNER_WHATSAPP, customerOrderText(o))
}
