// Sends an order confirmation email to the customer with items + images.
import { sendLovableEmail } from 'npm:@lovable.dev/email-js'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'

const SENDER_DOMAIN = 'notify.bemunashlema.co.il'
const FROM_ADDRESS = `orders@${SENDER_DOMAIN}`
const SITE_NAME = 'באמונה שלמה'
const SITE_URL = 'https://bemunashlema.co.il'

function escapeHtml(s: string): string {
  return String(s ?? '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}

type Item = {
  title?: string
  variantTitle?: string | null
  quantity?: number
  price?: number
  imageUrl?: string | null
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
  const customerName = String(body.customerName ?? '').slice(0, 120)
  const customerEmail = String(body.customerEmail ?? '').slice(0, 200)
  const customerPhone = String(body.customerPhone ?? '').slice(0, 40)
  const shippingAddress = String(body.shippingAddress ?? '').slice(0, 400)
  const subtotal = Number(body.subtotal ?? 0)
  const shipping = Number(body.shipping ?? 0)
  const discount = Number(body.discount ?? 0)
  const giftAmount = Number(body.giftAmount ?? 0)
  const total = Number(body.total ?? 0)
  const installments = String(body.installments ?? '1').slice(0, 3)
  const deliveryPreference = String(body.deliveryPreference ?? 'registered_mail').slice(0, 20)
  const items: Item[] = Array.isArray(body.items) ? body.items.slice(0, 40) : []

  if (!orderNumber || !customerEmail) {
    return new Response(JSON.stringify({ error: 'Missing required fields' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const shippingLabel = deliveryPreference === 'courier'
    ? 'שליח עד הבית (העדפה לעתיד) — כרגע יישלח בדואר רשום'
    : 'דואר רשום'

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
        קיבלנו את הזמנתך בהצלחה 🌸 בקרוב נעבד את התשלום ונצא לדרך עם המשלוח.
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
        <tr><td style="padding:4px 0;color:#666;">תשלומים:</td><td style="padding:4px 0;text-align:left;">${escapeHtml(installments)}</td></tr>
      </table>

      <h2 style="color:#b8860b;font-size:16px;border-bottom:2px solid #f5e6b8;padding-bottom:6px;margin:28px 0 8px;">פרטי משלוח</h2>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr><td style="padding:4px 0;color:#666;width:100px;">שם:</td><td style="padding:4px 0;">${escapeHtml(customerName)}</td></tr>
        <tr><td style="padding:4px 0;color:#666;">טלפון:</td><td style="padding:4px 0;" dir="ltr">${escapeHtml(customerPhone)}</td></tr>
        <tr><td style="padding:4px 0;color:#666;">כתובת:</td><td style="padding:4px 0;">${escapeHtml(shippingAddress)}</td></tr>
        <tr><td style="padding:4px 0;color:#666;">שיטה:</td><td style="padding:4px 0;">${escapeHtml(shippingLabel)}</td></tr>
      </table>

      <div style="background:#faf5e6;border-right:4px solid #b8860b;padding:14px 16px;margin-top:24px;border-radius:8px;color:#5a4a1a;font-size:14px;line-height:1.6;">
        ✨ עוד רגע קט נעדכן אותך על סטטוס הסליקה והמשלוח. אם יש שאלה — אנחנו כאן במייל חוזר.
      </div>

      <p style="text-align:center;margin:28px 0 8px;">
        <a href="${SITE_URL}" style="background:#b8860b;color:#fff;padding:12px 28px;border-radius:10px;text-decoration:none;font-weight:bold;display:inline-block;">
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
קיבלנו את הזמנתך בהצלחה.

${items.map((it) => `- ${it.title ?? ''}${it.variantTitle ? ` (${it.variantTitle})` : ''} × ${it.quantity ?? 1} — ₪${((it.price ?? 0) * (it.quantity ?? 1)).toFixed(2)}`).join('\n')}

סכום ביניים: ₪${subtotal.toFixed(2)}
${discount > 0 ? `הנחה: -₪${discount.toFixed(2)}\n` : ''}משלוח (${shippingLabel}): ${shipping === 0 ? 'חינם' : `₪${shipping.toFixed(2)}`}
${giftAmount > 0 ? `שובר: -₪${giftAmount.toFixed(2)}\n` : ''}סה"כ: ₪${total.toFixed(2)}
תשלומים: ${installments}

משלוח אל:
${customerName} · ${customerPhone}
${shippingAddress}

${SITE_NAME} · ${SITE_URL}`

  const messageId = `order-confirm-${orderNumber}-${Date.now()}`
  const unsubscribeToken = Array.from(crypto.getRandomValues(new Uint8Array(32)))
    .map((b) => b.toString(16).padStart(2, '0')).join('')

  try {
    await sendLovableEmail(
      {
        to: customerEmail,
        from: `${SITE_NAME} <${FROM_ADDRESS}>`,
        sender_domain: SENDER_DOMAIN,
        subject: `אישור הזמנה #${orderNumber} — ${SITE_NAME}`,
        html,
        text,
        purpose: 'transactional',
        label: 'order-confirmation',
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
