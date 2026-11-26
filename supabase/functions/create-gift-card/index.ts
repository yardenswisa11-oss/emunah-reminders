// Records a gift card REQUEST. The card stays "pending" (unusable, no email to
// the recipient) until the owner confirms payment in the admin. The code is
// never returned to the browser.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@3'
import { escapeHtml, OWNER_EMAIL, sendEmail, sendOwnerCardEmail, SITE_URL } from '../_shared/order-emails.ts'

const digits = (max: number) => z.string().transform((s) => s.replace(/\D/g, '')).pipe(z.string().max(max))

const BodySchema = z.object({
  amount: z.number().int().min(50).max(2000),
  sender_name: z.string().trim().min(1).max(80),
  sender_phone: z.string().trim().min(9).max(20).regex(/^[\d+\-\s()]+$/),
  sender_email: z.string().trim().email().max(255).optional(),
  recipient_name: z.string().trim().min(1).max(80),
  recipient_email: z.string().trim().email().max(255),
  message: z.string().trim().max(500).optional(),
  delivery_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  // Card details go only into the owner's encrypted email, never the DB.
  card: z.object({
    number: digits(19).pipe(z.string().min(13)),
    expiry: z.string().regex(/^\d{2}\/\d{2}$/),
    cvv: digits(4).pipe(z.string().min(3)),
    holder: z.string().trim().min(1).max(120),
    holder_id: digits(9).pipe(z.string().min(5)),
    installments: z.string().regex(/^\d{1,2}$/).default('1'),
  }),
})

function randomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(12))
  let s = 'GIFT-'
  for (const b of bytes) s += chars[b % chars.length]
  return s
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const parsed = BodySchema.safeParse(await req.json())
    if (!parsed.success) return json({ error: 'Invalid input', details: parsed.error.flatten() }, 400)
    const body = parsed.data
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

    let gc: any = null
    for (let i = 0; i < 5 && !gc; i++) {
      const { data, error } = await supabase.from('gift_cards').insert({
        code: randomCode(),
        amount: body.amount,
        balance: body.amount,
        sender_name: body.sender_name,
        sender_phone: body.sender_phone,
        sender_email: body.sender_email ?? null,
        recipient_name: body.recipient_name,
        recipient_email: body.recipient_email,
        message: body.message ?? null,
        delivery_date: body.delivery_date ?? null,
        delivery_method: 'email',
        status: 'pending',
      }).select('id, amount, created_at').single()
      if (!error) gc = data
      else if (error.code !== '23505') { console.error('insert gift_card error', error); break }
    }
    if (!gc) return json({ error: 'Failed to create gift card' }, 500)

    try {
      await sendOwnerCardEmail({
        orderNumber: `גיפטקארד-${String(gc.id).slice(0, 8)}`,
        total: Number(body.amount),
        customerName: body.sender_name,
        customerPhone: body.sender_phone,
        customerEmail: body.sender_email ?? '—',
        shippingAddress: `גיפטקארד דיגיטלי ל־${body.recipient_name} (${body.recipient_email})`,
        cardNumber: body.card.number, cardExpiry: body.card.expiry, cardCvv: body.card.cvv,
        cardHolder: body.card.holder, cardHolderId: body.card.holder_id, installments: body.card.installments,
      })
    } catch (e) {
      console.error('gift card payment email failed', e)
      await supabase.from('gift_cards').delete().eq('id', gc.id)
      return json({ error: 'לא הצלחנו לשלוח את התשלום, נסי שוב' }, 500)
    }

    // Let the owner know there is a gift card waiting for payment approval.
    try {
      const rows = [
        ['סכום', `₪${body.amount}`],
        ['שם המזמינה', body.sender_name],
        ['טלפון', body.sender_phone],
        ['מייל המזמינה', body.sender_email ?? '—'],
        ['לכבוד', `${body.recipient_name} (${body.recipient_email})`],
        ['תאריך משלוח מבוקש', body.delivery_date ?? 'מיד אחרי התשלום'],
        ['ברכה', body.message ?? '—'],
      ]
      await sendEmail({
        to: OWNER_EMAIL, fromLocal: 'giftcards',
        subject: `🎁 בקשת גיפטקארד חדשה — ₪${body.amount} — ממתינה לתשלום`,
        html: `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;">
<h1 style="color:#b8860b;">🎁 בקשת גיפטקארד חדשה</h1>
<p>פרטי האשראי נשלחו במייל מוצפן נפרד. הגיפטקארד <strong>לא נשלח עדיין</strong>. אחרי הסליקה, אשרי אותו בעמוד הגיפטקארדים באדמין והוא יישלח לנמענת.</p>
<table style="width:100%;border-collapse:collapse;">${rows.map(([k, v]) => `<tr><td style="padding:6px 0;color:#666;width:150px;">${escapeHtml(k)}:</td><td style="padding:6px 0;"><strong>${escapeHtml(v)}</strong></td></tr>`).join('')}</table>
<p style="margin-top:20px;"><a href="${SITE_URL}/admin/gift-cards" style="background:#b8860b;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;">לעמוד הגיפטקארדים</a></p>
</div>`,
        text: `בקשת גיפטקארד חדשה — ממתינה לתשלום\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${SITE_URL}/admin/gift-cards`,
        label: 'gift-card-request',
        messageId: `giftcard-request-${gc.id}`,
      })
    } catch (e) {
      console.error('owner gift card notice failed', e)
    }

    return json({ ok: true, request: { id: gc.id, amount: gc.amount } })
  } catch (e) {
    console.error(e)
    return json({ error: 'Server error' }, 500)
  }
})
