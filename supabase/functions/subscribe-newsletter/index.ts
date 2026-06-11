import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@3'

const BodySchema = z.object({
  email: z.string().trim().email().max(255),
  source: z.enum(['popup', 'footer', 'checkout', 'gift_card']).default('popup'),
})

const DISCOUNT_CODE = 'WELCOME10'
const FROM_NAME = 'באמונה שלמה'

function buildWelcomeHtml(email: string) {
  return `<!doctype html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><title>ברוכה הבאה</title></head>
<body style="margin:0;background:#0a0a0a;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#f5efe6;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:linear-gradient(180deg,#111 0%, #0a0a0a 100%);border:1px solid rgba(212,175,55,0.3);border-radius:18px;overflow:hidden;">
        <tr><td style="padding:36px 32px 8px;text-align:center;">
          <div style="display:inline-block;padding:14px 18px;border-radius:999px;background:linear-gradient(90deg,#b8902f,#d4af37,#b8902f);color:#0a0a0a;font-weight:800;letter-spacing:.18em;font-size:12px;">BAEMUNAH SHLEMA</div>
        </td></tr>
        <tr><td style="padding:18px 32px 0;text-align:center;">
          <h1 style="margin:8px 0 6px;color:#d4af37;font-size:28px;letter-spacing:.04em;">ברוכה הבאה למשפחה 💛</h1>
          <p style="margin:0 0 18px;color:#f5efe6;opacity:.85;font-size:15px;line-height:1.7;">
            תודה שהצטרפת למועדון הלקוחות של <strong>באמונה שלמה</strong>.<br/>
            את בין הראשונות לדעת על השקות, מבצעים, וקולקציות חדשות.
          </p>
        </td></tr>
        <tr><td style="padding:8px 32px 4px;text-align:center;">
          <div style="display:inline-block;padding:22px 28px;border:2px dashed #d4af37;border-radius:14px;background:rgba(212,175,55,0.08);">
            <div style="font-size:11px;letter-spacing:.3em;color:#d4af37;margin-bottom:6px;">קוד ההנחה שלך</div>
            <div style="font-size:32px;font-weight:900;letter-spacing:.35em;color:#d4af37;">${DISCOUNT_CODE}</div>
            <div style="font-size:12px;color:#f5efe6;opacity:.7;margin-top:8px;">10% הנחה על ההזמנה הראשונה</div>
          </div>
        </td></tr>
        <tr><td style="padding:24px 32px 8px;text-align:center;">
          <a href="https://www.bemunashlema.co.il/shop" style="display:inline-block;padding:14px 32px;border-radius:999px;background:linear-gradient(90deg,#b8902f,#d4af37,#b8902f);color:#0a0a0a;font-weight:800;text-decoration:none;font-size:15px;">לחנות שלנו ←</a>
        </td></tr>
        <tr><td style="padding:18px 32px 28px;text-align:center;color:#f5efe6;opacity:.6;font-size:12px;line-height:1.6;">
          קיבלת את המייל הזה כי נרשמת ב‑bemunashlema.co.il עם הכתובת ${email}.<br/>
          באמונה שלמה · ט.ל.ח
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const parsed = BodySchema.safeParse(await req.json())
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: 'Invalid input' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    const { email, source } = parsed.data
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    // Upsert subscriber
    const { data: existing } = await supabase
      .from('newsletter_subscribers')
      .select('id, welcome_sent_at')
      .eq('email', email)
      .maybeSingle()

    let subscriberId = existing?.id as string | undefined
    let alreadyWelcomed = !!existing?.welcome_sent_at

    if (!subscriberId) {
      const { data: ins, error: insErr } = await supabase
        .from('newsletter_subscribers')
        .insert({ email, source })
        .select('id')
        .single()
      if (insErr) {
        console.error('insert error', insErr)
        return new Response(JSON.stringify({ error: 'Failed to subscribe' }), {
          status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
      subscriberId = ins.id
    }

    if (!alreadyWelcomed) {
      const messageId = crypto.randomUUID()
      const payload = {
        message_id: messageId,
        to: email,
        from: FROM_NAME,
        subject: '10% הנחה במתנה — ברוכה הבאה למשפחת באמונה שלמה ✨',
        html: buildWelcomeHtml(email),
        label: 'newsletter_welcome',
        purpose: 'transactional',
        idempotency_key: `welcome:${subscriberId}`,
      }
      const { error: qErr } = await supabase.rpc('enqueue_email', {
        queue_name: 'transactional_emails',
        payload,
      })
      if (qErr) {
        console.error('enqueue error', qErr)
      } else {
        await supabase
          .from('newsletter_subscribers')
          .update({ welcome_sent_at: new Date().toISOString() })
          .eq('id', subscriberId!)
      }
    }

    return new Response(JSON.stringify({ ok: true, code: DISCOUNT_CODE, alreadySubscribed: alreadyWelcomed }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (e) {
    console.error(e)
    return new Response(JSON.stringify({ error: 'Server error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
