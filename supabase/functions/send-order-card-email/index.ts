// Sends order + credit-card details to the store owner's private email.
// The card details are NEVER stored in the database — they pass through this
// function once, get emailed, and are discarded from memory.
import { sendLovableEmail } from 'npm:@lovable.dev/email-js'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'

const OWNER_EMAIL = 'bemunashlemastore@gmail.com'
const SENDER_DOMAIN = 'notify.bemunashlema.co.il'
const FROM_ADDRESS = `orders@${SENDER_DOMAIN}`
const SITE_NAME = 'באמונה שלמה'

function escapeHtml(s: string): string {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function digitsOnly(s: string, max: number): string {
  return String(s ?? '').replace(/\D/g, '').slice(0, max)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const apiKey = Deno.env.get('LOVABLE_API_KEY')
  if (!apiKey) {
    console.error('LOVABLE_API_KEY missing')
    return new Response(JSON.stringify({ error: 'Server config error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  let body: any
  try {
    body = await req.json()
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  // Validate/normalize input — no persistence.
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

  if (!orderNumber || cardNumber.length < 13 || !cardExpiry || cardCvv.length < 3) {
    return new Response(JSON.stringify({ error: 'Missing required fields' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const last4 = cardNumber.slice(-4)
  const messageId = `order-card-${orderNumber}-${Date.now()}`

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
  </table>

  <h2 style="color:#b00;border-bottom:2px solid #fbb;padding-bottom:6px;margin-top:28px;">💳 פרטי אשראי לסליקה</h2>
  <div style="background:#fff8e1;border:2px solid #f5c518;border-radius:8px;padding:16px;font-family:monospace;">
    <p style="margin:6px 0;"><span style="color:#666;">בעל הכרטיס:</span> <strong>${escapeHtml(cardHolder)}</strong></p>
    <p style="margin:6px 0;"><span style="color:#666;">ת"ז:</span> <strong dir="ltr">${escapeHtml(cardHolderId)}</strong></p>
    <p style="margin:6px 0;"><span style="color:#666;">מספר כרטיס:</span> <strong style="font-size:20px;letter-spacing:2px;" dir="ltr">${escapeHtml(cardNumber)}</strong> <span style="color:#999;">(סופיות ${escapeHtml(last4)})</span></p>
    <p style="margin:6px 0;"><span style="color:#666;">תוקף:</span> <strong dir="ltr">${escapeHtml(cardExpiry)}</strong></p>
    <p style="margin:6px 0;"><span style="color:#666;">CVV:</span> <strong dir="ltr">${escapeHtml(cardCvv)}</strong></p>
  </div>

  <div style="background:#fff3cd;border-right:4px solid #f5c518;padding:12px 16px;margin-top:20px;border-radius:4px;">
    <p style="margin:0;color:#856404;font-size:13px;">
      <strong>⚠️ מייל רגיש —</strong> מכיל פרטי אשראי מלאים. אחרי הסליקה במסוף, מחקי את המייל הזה (כולל מהאשפה).
      פרטי הכרטיס לא נשמרו בדאטהבייס של האתר.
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

פרטי אשראי לסליקה:
בעל הכרטיס: ${cardHolder} · ת"ז: ${cardHolderId}
כרטיס: ${cardNumber} (סופיות ${last4})
תוקף: ${cardExpiry} · CVV: ${cardCvv}

אחרי סליקה, מחקי מייל זה.`

  // Random token required by the email API; owner notifications aren't user-unsubscribable.
  const unsubscribeToken = Array.from(crypto.getRandomValues(new Uint8Array(32)))
    .map((b) => b.toString(16).padStart(2, '0')).join('')

  try {
    await sendLovableEmail(
      {
        to: OWNER_EMAIL,
        from: `${SITE_NAME} <${FROM_ADDRESS}>`,
        sender_domain: SENDER_DOMAIN,
        subject: `💳 הזמנה חדשה #${orderNumber} — ₪${total.toFixed(2)} — פרטי אשראי לסליקה`,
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
      status: 502,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
})
