// Sends order + credit-card details to the store owner's private email.
// Card details are encrypted with a password (AES-GCM/PBKDF2) and included
// in the email as a link to a decrypt page. Nothing is persisted server-side.
import { sendLovableEmail } from 'npm:@lovable.dev/email-js'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'

const OWNER_EMAIL = 'bemunashlemastore@gmail.com'
const SENDER_DOMAIN = 'notify.bemunashlema.co.il'
const FROM_ADDRESS = `orders@${SENDER_DOMAIN}`
const SITE_NAME = 'באמונה שלמה'
const SITE_URL = 'https://bemunashlema.co.il'
// Password required to decrypt card details in the browser.
const CARD_PASSWORD = '014bemunashlema'

function escapeHtml(s: string): string {
  return String(s ?? '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}
function digitsOnly(s: string, max: number): string {
  return String(s ?? '').replace(/\D/g, '').slice(0, max)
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
  const keyMaterial = await crypto.subtle.importKey(
    'raw', enc.encode(password), 'PBKDF2', false, ['deriveKey'],
  )
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false, ['encrypt'],
  )
  const ct = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plaintext)),
  )
  return `${b64url(salt)}.${b64url(iv)}.${b64url(ct)}`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const apiKey = Deno.env.get('LOVABLE_API_KEY')
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'Server config error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  let body: any
  try { body = await req.json() } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const orderNumber = String(body.orderNumber ?? '').slice(0, 40)
  const total = Number(body.total ?? 0)
  const customerName = String(body.customerName ?? '').slice(0, 120)
  const customerPhone = String(body.customerPhone ?? '').slice(0, 40)
  const customerEmail = String(body.customerEmail ?? '').slice(0, 200)
  const shippingAddress = String(body.shippingAddress ?? '').slice(0, 400)
  const cardNumber = digitsOnly(body.cardNumber, 19)
  const cardExpiry = String(body.cardExpiry ?? '').slice(0, 7)
  const cardCvv = digitsOnly(body.cardCvv, 4)
  const cardHolder = String(body.cardHolder ?? '').slice(0, 120)
  const cardHolderId = digitsOnly(body.cardHolderId, 9)
  const installments = digitsOnly(String(body.installments ?? '1'), 2) || '1'
  const deliveryPreference = String(body.deliveryPreference ?? 'registered_mail').slice(0, 20)

  if (!orderNumber || cardNumber.length < 13 || !cardExpiry || cardCvv.length < 3) {
    return new Response(JSON.stringify({ error: 'Missing required fields' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const last4 = cardNumber.slice(-4)
  const messageId = `order-card-${orderNumber}-${Date.now()}`

  const cardPayload = JSON.stringify({
    orderNumber, cardHolder, cardHolderId, cardNumber, cardExpiry, cardCvv, installments,
  })
  const encrypted = await encryptPayload(cardPayload, CARD_PASSWORD)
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
    <tr><td style="padding:6px 0;color:#666;">שיטת משלוח:</td><td style="padding:6px 0;"><strong>${deliveryPreference === 'courier' ? 'שליח עד הבית (העדפה לעתיד)' : 'דואר רשום'}</strong></td></tr>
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
שיטת משלוח: ${deliveryPreference === 'courier' ? 'שליח עד הבית (העדפה לעתיד)' : 'דואר רשום'}
סופיות כרטיס: ${last4}

לפתיחת פרטי האשראי המוצפנים (דורש סיסמה):
${decryptUrl}

אחרי סליקה, מחקי מייל זה.`

  const unsubscribeToken = Array.from(crypto.getRandomValues(new Uint8Array(32)))
    .map((b) => b.toString(16).padStart(2, '0')).join('')

  try {
    await sendLovableEmail(
      {
        to: OWNER_EMAIL,
        from: `${SITE_NAME} <${FROM_ADDRESS}>`,
        sender_domain: SENDER_DOMAIN,
        subject: `🔒 הזמנה חדשה #${orderNumber} — ₪${total.toFixed(2)} — פרטי אשראי מוצפנים`,
        html,
        text,
        purpose: 'transactional',
        label: 'order-card-details',
        idempotency_key: messageId,
        message_id: messageId,
        unsubscribe_token: unsubscribeToken,
      },
      { apiKey, sendUrl: Deno.env.get('LOVABLE_SEND_URL') },
    )
  } catch (e) {
    console.error('sendLovableEmail failed', e)
    return new Response(JSON.stringify({ error: 'Send failed', details: String((e as Error).message ?? e) }), {
      status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
})
