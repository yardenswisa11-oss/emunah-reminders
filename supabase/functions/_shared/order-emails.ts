// Order email builders + sender, used only by the place-order server
// function so emails go out only for orders that exist in the database.
import { sendLovableEmail } from 'npm:@lovable.dev/email-js'
import { remindersAppGift } from './reminders-app-gift.ts'
import { ownerToCustomerLink } from './whatsappLinks.ts'

export const OWNER_EMAIL = 'bemunashlemastore@gmail.com'
export const SENDER_DOMAIN = 'notify.bemunashlema.co.il'
export const SITE_NAME = 'באמונה שלמה'
export const SITE_URL = 'https://bemunashlema.co.il'
// Password the owner types on /decrypt-card. Kept only as a project secret.
function cardPassword(): string {
  const pw = Deno.env.get('CARD_DECRYPT_PASSWORD')
  if (!pw || pw.length < 8) throw new Error('Card password not configured')
  return pw
}

export function escapeHtml(s: unknown): string {
  return String(s ?? '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}
function b64url(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}
async function encryptPayload(plaintext: string, password: string): Promise<string> {
  const enc = new TextEncoder()
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' },
    keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['encrypt'],
  )
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plaintext)))
  return `${b64url(salt)}.${b64url(iv)}.${b64url(ct)}`
}
const token = () => Array.from(crypto.getRandomValues(new Uint8Array(32)))
  .map((b) => b.toString(16).padStart(2, '0')).join('')

export async function sendEmail(p: {
  to: string; fromLocal: string; subject: string; html: string; text: string; label: string; messageId: string
}) {
  const apiKey = Deno.env.get('LOVABLE_API_KEY')
  if (!apiKey) throw new Error('Server config error')
  await sendLovableEmail(
    {
      to: p.to,
      from: `${SITE_NAME} <${p.fromLocal}@${SENDER_DOMAIN}>`,
      sender_domain: SENDER_DOMAIN,
      subject: p.subject,
      html: p.html,
      text: p.text,
      purpose: 'transactional',
      label: p.label,
      idempotency_key: p.messageId,
      message_id: p.messageId,
      unsubscribe_token: token(),
    },
    { apiKey, sendUrl: Deno.env.get('LOVABLE_SEND_URL') },
  )
}

export type OrderEmailItem = { title: string; variantTitle: string | null; quantity: number; price: number; imageUrl: string | null }

// Still used by the (currently closed) gift-card purchase function.
export async function sendOwnerCardEmail(p: {
  orderNumber: string; total: number; customerName: string; customerPhone: string; customerEmail: string
  shippingAddress: string; cardNumber: string; cardExpiry: string; cardCvv: string; cardHolder: string
  cardHolderId: string; installments: string
}) {
  const { orderNumber, total, customerName, customerPhone, customerEmail, shippingAddress,
    cardNumber, cardExpiry, cardCvv, cardHolder, cardHolderId, installments } = p
  const last4 = cardNumber.slice(-4)
  const encrypted = await encryptPayload(JSON.stringify({
    orderNumber, cardHolder, cardHolderId, cardNumber, cardExpiry, cardCvv, installments,
  }), cardPassword())
  const decryptUrl = `${SITE_URL}/decrypt-card#${encrypted}`
  const html = `<!DOCTYPE html>
<html dir="rtl" lang="he"><head><meta charset="utf-8"><title>הזמנה חדשה #${escapeHtml(orderNumber)}</title></head>
<body style="font-family:Arial,sans-serif;background:#fff;color:#111;padding:24px;max-width:640px;margin:0 auto;">
  <h1 style="color:#b8860b;margin:0 0 8px;">🛍️ הזמנה חדשה #${escapeHtml(orderNumber)}</h1>
  <p style="color:#666;margin:0 0 20px;">התקבלה הזמנה חדשה הממתינה לסליקה ידנית.</p>

  <h2 style="color:#333;border-bottom:2px solid #f5e6b8;padding-bottom:6px;">פרטי הלקוחה</h2>
  <table style="width:100%;border-collapse:collapse;">
    <tr><td style="padding:6px 0;color:#666;width:120px;">שם:</td><td style="padding:6px 0;"><strong>${escapeHtml(customerName)}</strong></td></tr>
    <tr><td style="padding:6px 0;color:#666;">טלפון:</td><td style="padding:6px 0;" dir="ltr"><strong>${escapeHtml(customerPhone)}</strong></td></tr>
    <tr><td style="padding:6px 0;color:#666;">אימייל:</td><td style="padding:6px 0;" dir="ltr">${escapeHtml(customerEmail)}</td></tr>
    <tr><td style="padding:6px 0;color:#666;vertical-align:top;">כתובת:</td><td style="padding:6px 0;">${escapeHtml(shippingAddress)}</td></tr>
    <tr><td style="padding:6px 0;color:#666;">סכום לסליקה:</td><td style="padding:6px 0;color:#b8860b;font-size:20px;"><strong>₪${total.toFixed(2)}</strong></td></tr>
    <tr><td style="padding:6px 0;color:#666;">תשלומים:</td><td style="padding:6px 0;"><strong>${escapeHtml(installments)}</strong></td></tr>
    <tr><td style="padding:6px 0;color:#666;">שיטת משלוח:</td><td style="padding:6px 0;"><strong>${'שליח עד הבית'}</strong></td></tr>
    <tr><td style="padding:6px 0;color:#666;">סופיות כרטיס:</td><td style="padding:6px 0;" dir="ltr"><strong>•••• ${escapeHtml(last4)}</strong></td></tr>
  </table>

  <h2 style="color:#b00;border-bottom:2px solid #fbb;padding-bottom:6px;margin-top:28px;">🔒 פרטי אשראי מוצפנים</h2>
  <p style="margin:0 0 12px;color:#333;">לחצי על הכפתור והזיני את הסיסמה כדי לראות את פרטי הכרטיס:</p>
  <p style="text-align:center;margin:20px 0;">
    <a href="${decryptUrl}" style="background:#b8860b;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:16px;display:inline-block;">
      🔓 פתחי פרטי אשראי
    </a>
  </p>
  <p style="color:#666;font-size:12px;word-break:break-all;text-align:center;">
    או העתיקי את הקישור:<br><span dir="ltr">${escapeHtml(decryptUrl)}</span>
  </p>

  <div style="background:#fff3cd;border-right:4px solid #f5c518;padding:12px 16px;margin-top:20px;border-radius:4px;">
    <p style="margin:0;color:#856404;font-size:13px;">
      <strong>🔐 מייל מאובטח —</strong> פרטי האשראי מוצפנים ודורשים סיסמה לפתיחה.
      אחרי הסליקה במסוף, מחקי את המייל הזה (כולל מהאשפה). פרטי הכרטיס לא נשמרו בדאטהבייס.
    </p>
  </div>

  <p style="color:#999;font-size:12px;margin-top:24px;text-align:center;">
    ${SITE_NAME} · notify.bemunashlema.co.il
  </p>
</body></html>`

  const text = `הזמנה חדשה #${orderNumber}
לקוח: ${customerName} | ${customerPhone} | ${customerEmail}
כתובת: ${shippingAddress}
סכום: ₪${total.toFixed(2)} · תשלומים: ${installments}
שיטת משלוח: ${'שליח עד הבית'}
סופיות כרטיס: ${last4}

לפתיחת פרטי האשראי המוצפנים (דורש סיסמה):
${decryptUrl}

אחרי סליקה, מחקי מייל זה.`


  await sendEmail({
    to: OWNER_EMAIL, fromLocal: 'orders',
    subject: `🔒 הזמנה חדשה #${orderNumber} — ₪${total.toFixed(2)} — פרטי אשראי מוצפנים`,
    html, text, label: 'order-card-details', messageId: `order-card-${orderNumber}`,
  })
}

export async function sendOwnerOrderEmail(p: {
  orderNumber: string; total: number; customerName: string; customerPhone: string; customerEmail: string
  shippingAddress: string; customerNotes: string; items: OrderEmailItem[]
}) {
  const { orderNumber, total, customerName, customerPhone, customerEmail, shippingAddress, customerNotes, items } = p
  const waLink = ownerToCustomerLink({ orderNumber, customerName, customerPhone, total })
  const itemsText = items.map((it) => `- ${it.title}${it.variantTitle && it.variantTitle !== 'Default' ? ` (${it.variantTitle})` : ''} × ${it.quantity} — ₪${(it.price * it.quantity).toFixed(2)}`).join('\n')
  const itemsHtml = items.map((it) => {
    const photo = it.imageUrl
      ? `<img src="${escapeHtml(it.imageUrl)}" alt="${escapeHtml(it.title)}" width="72" height="72" style="border-radius:8px;object-fit:cover;display:block;border:1px solid #e5e5e5;" />`
      : `<div style="width:72px;height:72px;background:#f3f3f3;border-radius:8px;"></div>`
    return `<tr><td style="padding:6px 0;width:84px;vertical-align:middle;">${photo}</td><td style="padding:6px 0;vertical-align:middle;">${escapeHtml(it.title)}${it.variantTitle && it.variantTitle !== 'Default' ? ` <span style="color:#888;">(${escapeHtml(it.variantTitle)})</span>` : ''}</td><td style="padding:6px 0;white-space:nowrap;vertical-align:middle;">× ${it.quantity}</td><td style="padding:6px 0;text-align:left;white-space:nowrap;vertical-align:middle;">₪${(it.price * it.quantity).toFixed(2)}</td></tr>`
  }).join('')
  const html = `<!DOCTYPE html>
<html dir="rtl" lang="he"><head><meta charset="utf-8"><title>הזמנה חדשה #${escapeHtml(orderNumber)}</title></head>
<body style="font-family:Arial,sans-serif;background:#fff;color:#111;padding:24px;max-width:640px;margin:0 auto;">
  <h1 style="color:#b8860b;margin:0 0 8px;">🛍️ הזמנה חדשה #${escapeHtml(orderNumber)}</h1>
  <p style="color:#666;margin:0 0 20px;">ההזמנה ממתינה לתשלום. שלחי ללקוחה קישור לתשלום בווצאפ.</p>
  ${waLink ? `<p style="text-align:center;margin:20px 0;">
    <a href="${escapeHtml(waLink)}" style="background:#25d366;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:16px;display:inline-block;">
      שלחי ללקוחה קישור תשלום בווצאפ
    </a>
  </p>` : `<p style="color:#b00;">מספר הטלפון של הלקוחה אינו מתאים לווצאפ — צרי איתה קשר בטלפון או במייל.</p>`}
  <h2 style="color:#333;border-bottom:2px solid #f5e6b8;padding-bottom:6px;">פרטי הלקוחה</h2>
  <table style="width:100%;border-collapse:collapse;">
    <tr><td style="padding:6px 0;color:#666;width:120px;">שם:</td><td style="padding:6px 0;"><strong>${escapeHtml(customerName)}</strong></td></tr>
    <tr><td style="padding:6px 0;color:#666;">טלפון:</td><td style="padding:6px 0;" dir="ltr"><strong>${escapeHtml(customerPhone)}</strong></td></tr>
    <tr><td style="padding:6px 0;color:#666;">אימייל:</td><td style="padding:6px 0;" dir="ltr">${escapeHtml(customerEmail)}</td></tr>
    <tr><td style="padding:6px 0;color:#666;vertical-align:top;">כתובת:</td><td style="padding:6px 0;">${escapeHtml(shippingAddress)}</td></tr>
    ${customerNotes ? `<tr><td style="padding:6px 0;color:#666;vertical-align:top;">הערות:</td><td style="padding:6px 0;">${escapeHtml(customerNotes)}</td></tr>` : ''}
    <tr><td style="padding:6px 0;color:#666;">סכום לתשלום:</td><td style="padding:6px 0;color:#b8860b;font-size:20px;"><strong>₪${total.toFixed(2)}</strong></td></tr>
  </table>
  <h2 style="color:#333;border-bottom:2px solid #f5e6b8;padding-bottom:6px;margin-top:24px;">פריטים</h2>
  <table style="width:100%;border-collapse:collapse;">${itemsHtml}</table>
  <p style="color:#999;font-size:12px;margin-top:24px;text-align:center;">${SITE_NAME} · notify.bemunashlema.co.il</p>
</body></html>`
  const text = `הזמנה חדשה #${orderNumber} — ממתינה לתשלום
לקוחה: ${customerName} | ${customerPhone} | ${customerEmail}
כתובת: ${shippingAddress}
${customerNotes ? `הערות: ${customerNotes}\n` : ''}${itemsText}
סכום לתשלום: ₪${total.toFixed(2)}
${waLink ? `לשליחת קישור תשלום בווצאפ: ${waLink}` : ''}`

  await sendEmail({
    to: OWNER_EMAIL, fromLocal: 'orders',
    subject: `הזמנה חדשה #${orderNumber} — ₪${total.toFixed(2)} — לשלוח קישור תשלום`,
    html, text, label: 'order-owner-notice', messageId: `order-owner-${orderNumber}`,
  })
}

export async function sendCustomerConfirmation(p: {
  orderNumber: string; customerName: string; customerEmail: string; customerPhone: string; shippingAddress: string
  subtotal: number; shipping: number; discount: number; giftAmount: number; total: number
  items: OrderEmailItem[]
}) {
  const { orderNumber, customerName, customerEmail, customerPhone, shippingAddress,
    subtotal, shipping, discount, giftAmount, total, items } = p
  const shippingLabel = 'שליח עד הבית'
  const appGift = remindersAppGift(SITE_URL)
  const itemsHtml = items.map((it) => {
    const qty = Number(it.quantity ?? 1)
    const price = Number(it.price ?? 0)
    const line = qty * price
    const img = it.imageUrl
      ? `<img src="${escapeHtml(it.imageUrl)}" alt="${escapeHtml(it.title ?? '')}" width="80" height="80" style="border-radius:8px;object-fit:cover;display:block;border:1px solid #f0e6c8;" />`
      : `<div style="width:80px;height:80px;background:#faf5e6;border-radius:8px;"></div>`
    return `
    <tr>
      <td style="padding:12px 8px;vertical-align:top;width:96px;">${img}</td>
      <td style="padding:12px 8px;vertical-align:top;">
        <div style="font-weight:600;color:#333;font-size:15px;">${escapeHtml(it.title ?? '')}</div>
        ${it.variantTitle ? `<div style="color:#888;font-size:13px;margin-top:2px;">${escapeHtml(it.variantTitle)}</div>` : ''}
        <div style="color:#666;font-size:13px;margin-top:6px;">כמות: <strong>${qty}</strong> · ₪${price.toFixed(2)} ליחידה</div>
      </td>
      <td style="padding:12px 8px;vertical-align:top;text-align:left;white-space:nowrap;color:#b8860b;font-weight:700;">
        ₪${line.toFixed(2)}
      </td>
    </tr>`
  }).join('')

  const html = `<!DOCTYPE html>
<html dir="rtl" lang="he"><head><meta charset="utf-8"><title>אישור הזמנה #${escapeHtml(orderNumber)}</title></head>
<body style="margin:0;padding:24px;background:#fbf7ec;font-family:Arial,'Segoe UI',sans-serif;color:#2b2b2b;">
  <div style="max-width:640px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(184,134,11,0.08);">
    <div style="background:linear-gradient(135deg,#b8860b,#d4a437);padding:28px 24px;text-align:center;color:#fff;">
      <div style="font-size:14px;opacity:.9;letter-spacing:1px;">${SITE_NAME}</div>
      <h1 style="margin:8px 0 4px;font-size:26px;">תודה על ההזמנה 💛</h1>
      <div style="opacity:.95;">הזמנה #${escapeHtml(orderNumber)}</div>
    </div>

    <div style="padding:24px;">
      <p style="margin:0 0 16px;font-size:16px;">שלום ${escapeHtml(customerName || 'לקוחה יקרה')},</p>
      <p style="margin:0 0 20px;line-height:1.7;color:#444;">
        קיבלנו את הזמנתך בהצלחה 🌸 נשלח לך בווצאפ קישור לתשלום מאובטח, ואחרי התשלום נצא לדרך עם המשלוח.
        להלן פירוט ההזמנה:
      </p>

      <h2 style="color:#b8860b;font-size:16px;border-bottom:2px solid #f5e6b8;padding-bottom:6px;margin:24px 0 8px;">המוצרים שלך</h2>
      <table style="width:100%;border-collapse:collapse;">
        ${itemsHtml || '<tr><td style="padding:12px;color:#888;">אין פריטים</td></tr>'}
      </table>

      <table style="width:100%;border-collapse:collapse;margin-top:20px;font-size:14px;">
        <tr><td style="padding:6px 0;color:#666;">סכום ביניים:</td><td style="padding:6px 0;text-align:left;">₪${subtotal.toFixed(2)}</td></tr>
        ${discount > 0 ? `<tr><td style="padding:6px 0;color:#666;">הנחה:</td><td style="padding:6px 0;text-align:left;color:#2b8a3e;">-₪${discount.toFixed(2)}</td></tr>` : ''}
        <tr><td style="padding:6px 0;color:#666;">משלוח (${escapeHtml(shippingLabel)}):</td><td style="padding:6px 0;text-align:left;">${shipping === 0 ? 'חינם' : `₪${shipping.toFixed(2)}`}</td></tr>
        ${giftAmount > 0 ? `<tr><td style="padding:6px 0;color:#666;">שובר מתנה:</td><td style="padding:6px 0;text-align:left;color:#2b8a3e;">-₪${giftAmount.toFixed(2)}</td></tr>` : ''}
        <tr><td style="padding:12px 0 0;color:#333;font-weight:700;font-size:16px;border-top:1px solid #eee;">סה"כ לתשלום:</td>
            <td style="padding:12px 0 0;text-align:left;color:#b8860b;font-weight:800;font-size:20px;border-top:1px solid #eee;">₪${total.toFixed(2)}</td></tr>
      </table>

      <h2 style="color:#b8860b;font-size:16px;border-bottom:2px solid #f5e6b8;padding-bottom:6px;margin:28px 0 8px;">פרטי משלוח</h2>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr><td style="padding:4px 0;color:#666;width:100px;">שם:</td><td style="padding:4px 0;">${escapeHtml(customerName)}</td></tr>
        <tr><td style="padding:4px 0;color:#666;">טלפון:</td><td style="padding:4px 0;" dir="ltr">${escapeHtml(customerPhone)}</td></tr>
        <tr><td style="padding:4px 0;color:#666;">כתובת:</td><td style="padding:4px 0;">${escapeHtml(shippingAddress)}</td></tr>
        <tr><td style="padding:4px 0;color:#666;">שיטה:</td><td style="padding:4px 0;">${escapeHtml(shippingLabel)}</td></tr>
      </table>

      <div style="background:#faf5e6;border-right:4px solid #b8860b;padding:14px 16px;margin-top:24px;border-radius:8px;color:#5a4a1a;font-size:14px;line-height:1.6;">
        ✨ הקישור לתשלום יישלח אלייך בווצאפ למספר שהזנת. אין צורך למסור פרטי אשראי במייל. אם יש שאלה — אנחנו כאן במייל חוזר.
      </div>

      ${appGift.html}

      <p style="text-align:center;margin:28px 0 8px;">
        <a href="${SITE_URL}/shop" style="background:#b8860b;color:#fff;padding:12px 28px;border-radius:10px;text-decoration:none;font-weight:bold;display:inline-block;">
          חזרה לחנות
        </a>
      </p>
    </div>

    <div style="background:#faf5e6;padding:16px;text-align:center;color:#8a7135;font-size:12px;">
      באהבה, ${SITE_NAME} · <a href="${SITE_URL}" style="color:#8a7135;">bemunashlema.co.il</a>
    </div>
  </div>
</body></html>`

  const text = `תודה על ההזמנה #${orderNumber}

שלום ${customerName},
קיבלנו את הזמנתך בהצלחה. נשלח לך בווצאפ קישור לתשלום מאובטח.

${items.map((it) => `- ${it.title ?? ''}${it.variantTitle ? ` (${it.variantTitle})` : ''} × ${it.quantity ?? 1} — ₪${((it.price ?? 0) * (it.quantity ?? 1)).toFixed(2)}`).join('\n')}

סכום ביניים: ₪${subtotal.toFixed(2)}
${discount > 0 ? `הנחה: -₪${discount.toFixed(2)}\n` : ''}משלוח (${shippingLabel}): ${shipping === 0 ? 'חינם' : `₪${shipping.toFixed(2)}`}
${giftAmount > 0 ? `שובר: -₪${giftAmount.toFixed(2)}\n` : ''}סה"כ: ₪${total.toFixed(2)}

משלוח אל:
${customerName} · ${customerPhone}
${shippingAddress}

${appGift.text}

${SITE_NAME} · ${SITE_URL}`

  await sendEmail({
    to: customerEmail, fromLocal: 'orders',
    subject: `אישור הזמנה #${orderNumber} — ${SITE_NAME}`,
    html, text, label: 'order-confirmation', messageId: `order-confirm-${orderNumber}`,
  })
}
