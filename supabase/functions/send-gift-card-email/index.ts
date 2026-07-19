// Sends a branded gift card email to the recipient (and optional copy to sender).
import { sendLovableEmail } from 'npm:@lovable.dev/email-js'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'

const SENDER_DOMAIN = 'notify.bemunashlema.co.il'
const FROM_ADDRESS = `giftcards@${SENDER_DOMAIN}`
const SITE_NAME = 'באמונה שלמה'
const SITE_URL = 'https://bemunashlema.co.il'
const LOGO_URL = `${SITE_URL}/__l5e/assets-v1/fa772b18-4829-4d58-a1f6-50a96803ef2c/logo-shop.png`

function esc(s: unknown): string {
  return String(s ?? '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}

function buildHtml(p: {
  code: string
  amount: number
  senderName: string
  recipientName: string
  message?: string
  forRecipient: boolean
}): string {
  const greetingName = p.forRecipient ? p.recipientName : p.senderName
  const intro = p.forRecipient
    ? `${p.senderName} שלח/ה לך גיפטקארד מיוחד מ${SITE_NAME} 💝`
    : `שלחת בהצלחה גיפטקארד ל${p.recipientName} 💝`
  return `<!DOCTYPE html>
<html dir="rtl" lang="he"><head><meta charset="utf-8"><title>גיפטקארד ${SITE_NAME}</title></head>
<body style="margin:0;padding:0;background:#ffffff;font-family:'Segoe UI',Arial,sans-serif;color:#111;">
<div style="max-width:640px;margin:0 auto;padding:24px 16px;">
  <p style="font-size:16px;margin:0 0 6px;">שלום ${esc(greetingName)},</p>
  <p style="color:#555;margin:0 0 20px;font-size:14px;">${esc(intro)}</p>

  <!-- ===== GIFT CARD ===== -->
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,#0a0a0a 0%,#1a1410 50%,#0a0a0a 100%);border:1px solid #d4af37;border-radius:24px;overflow:hidden;">
    <tr><td style="padding:32px 28px;">
      <!-- Header -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td style="vertical-align:middle;">
            <img src="${LOGO_URL}" alt="${esc(SITE_NAME)}" width="120" style="display:block;max-width:120px;height:auto;filter:drop-shadow(0 2px 8px rgba(212,175,55,0.5));" />
          </td>
          <td style="vertical-align:middle;text-align:left;">
            <div style="font-size:10px;letter-spacing:4px;color:#d4af37;font-weight:bold;">GIFT CARD</div>
            <div style="font-size:10px;letter-spacing:3px;color:#e8dcc0;opacity:0.6;margin-top:4px;">גיפטקארד מתנה</div>
          </td>
        </tr>
      </table>

      <!-- Amount -->
      <div style="text-align:center;margin:36px 0 28px;">
        <div style="font-size:10px;letter-spacing:4px;color:#c9a24a;margin-bottom:6px;">ערך</div>
        <div style="font-size:64px;font-weight:900;color:#d4af37;line-height:1;text-shadow:0 2px 12px rgba(212,175,55,0.4);">
          ₪${p.amount}
        </div>
        <div style="height:1px;width:120px;margin:14px auto 0;background:linear-gradient(90deg,transparent,#d4af37,transparent);"></div>
      </div>

      <!-- Code -->
      <div style="text-align:center;margin:24px 0;">
        <div style="display:inline-block;padding:14px 24px;border:2px dashed #d4af37;border-radius:12px;background:rgba(212,175,55,0.08);">
          <div style="font-size:10px;letter-spacing:3px;color:#c9a24a;margin-bottom:4px;">קוד הגיפטקארד</div>
          <div style="font-size:22px;font-weight:900;color:#d4af37;letter-spacing:3px;font-family:'Courier New',monospace;">${esc(p.code)}</div>
        </div>
      </div>

      <!-- To / From / Message -->
      <div style="color:#e8dcc0;font-size:14px;text-align:right;line-height:1.9;">
        <div><span style="color:#c9a24a;">לכבוד:</span> <strong style="color:#fff;">${esc(p.recipientName)}</strong></div>
        <div><span style="color:#c9a24a;">מאת:</span> <strong style="color:#fff;">${esc(p.senderName)}</strong></div>
        ${p.message ? `<div style="margin-top:10px;padding:10px 14px;border-right:3px solid #d4af37;background:rgba(255,255,255,0.04);border-radius:6px;font-style:italic;color:#f0e6cf;">"${esc(p.message)}"</div>` : ''}
      </div>
    </td></tr>
  </table>
  <!-- ===== /GIFT CARD ===== -->

  <div style="background:#fff8e1;border:1px solid #f5e6b8;border-radius:12px;padding:16px 20px;margin-top:24px;text-align:right;">
    <p style="margin:0 0 8px;font-weight:bold;color:#8a6d1a;">איך משתמשים? 🛍️</p>
    <ol style="margin:0;padding-right:20px;color:#5c4a1a;font-size:14px;line-height:1.8;">
      <li>נכנסים ל<a href="${SITE_URL}/shop" style="color:#b8860b;font-weight:bold;">חנות באמונה שלמה</a></li>
      <li>בוחרים מוצרים ומוסיפים לעגלה</li>
      <li>בקופה מזינים את הקוד: <strong>${esc(p.code)}</strong></li>
    </ol>
  </div>

  <p style="text-align:center;margin:28px 0 8px;">
    <a href="${SITE_URL}/shop" style="display:inline-block;background:linear-gradient(135deg,#d4af37,#b8860b);color:#111;padding:14px 34px;border-radius:10px;text-decoration:none;font-weight:bold;font-size:16px;">לחנות עכשיו ✨</a>
  </p>

  <p style="text-align:center;color:#999;font-size:12px;margin:24px 0 0;">
    תוקף שנה מיום ההנפקה · ${SITE_NAME}<br>
    <a href="${SITE_URL}" style="color:#b8860b;text-decoration:none;">${SITE_URL.replace('https://','')}</a>
  </p>
</div>
</body></html>`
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

  const code = String(body.code ?? '').slice(0, 40)
  const amount = Number(body.amount ?? 0)
  const senderName = String(body.senderName ?? '').slice(0, 120)
  const senderEmail = String(body.senderEmail ?? '').slice(0, 200)
  const recipientName = String(body.recipientName ?? '').slice(0, 120)
  const recipientEmail = String(body.recipientEmail ?? '').slice(0, 200)
  const message = String(body.message ?? '').slice(0, 500)

  if (!code || !amount || !recipientEmail || !recipientName || !senderName) {
    return new Response(JSON.stringify({ error: 'Missing required fields' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  async function send(to: string, forRecipient: boolean) {
    const html = buildHtml({ code, amount, senderName, recipientName, message: message || undefined, forRecipient })
    const messageId = `giftcard-${code}-${forRecipient ? 'r' : 's'}-${Date.now()}`
    const unsubscribeToken = Array.from(crypto.getRandomValues(new Uint8Array(32)))
      .map((b) => b.toString(16).padStart(2, '0')).join('')
    await sendLovableEmail(
      {
        to,
        from: `${SITE_NAME} <${FROM_ADDRESS}>`,
        sender_domain: SENDER_DOMAIN,
        subject: forRecipient
          ? `🎁 קיבלת גיפטקארד מ${senderName} — ${SITE_NAME}`
          : `✅ הגיפטקארד שלך נשלח ל${recipientName}`,
        html,
        text: `גיפטקארד ${SITE_NAME}\nקוד: ${code}\nערך: ₪${amount}\nלכבוד: ${recipientName}\nמאת: ${senderName}${message ? `\nברכה: ${message}` : ''}\n\nלחנות: ${SITE_URL}/shop`,
        purpose: 'transactional',
        label: 'gift-card',
        idempotency_key: messageId,
        message_id: messageId,
        unsubscribe_token: unsubscribeToken,
      },
      { apiKey, sendUrl: Deno.env.get('LOVABLE_SEND_URL') },
    )
  }

  try {
    await send(recipientEmail, true)
    if (senderEmail && senderEmail !== recipientEmail) {
      await send(senderEmail, false)
    }
  } catch (e) {
    console.error('gift card email failed', e)
    return new Response(JSON.stringify({ error: 'Send failed', details: String((e as Error).message ?? e) }), {
      status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
})
