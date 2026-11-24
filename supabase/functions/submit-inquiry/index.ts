// Saves a customer inquiry (support / error report) and emails it to the shop
// owner. The email is built from the row read back from the database.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@3'
import { escapeHtml, OWNER_EMAIL, sendEmail, SITE_URL } from '../_shared/order-emails.ts'
import { isValidInquiryPhone } from '../_shared/inquiryValidation.ts'

const BodySchema = z.object({
  message: z.string().trim().min(3).max(2000),
  phone: z.string().trim().max(30).refine(isValidInquiryPhone, 'מספר הטלפון לא תקין').optional(),
  email: z.string().trim().email().max(255).optional().or(z.literal('')),
  name: z.string().trim().max(120).optional().or(z.literal('')),
  page_url: z.string().trim().max(500).optional(),
  kind: z.enum(['support', 'error']).default('support'),
})

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  try {
    const parsed = BodySchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return json({ error: 'נתונים לא תקינים', details: parsed.error.flatten().fieldErrors }, 400)
    const body = parsed.data

    const url = Deno.env.get('SUPABASE_URL')
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!url || !key) return json({ error: 'Server configuration missing' }, 500)
    const admin = createClient(url, key)

    // Signed-in customer: attach her account (optional — guests can send too).
    let userId: string | null = null
    let accountEmail: string | null = null
    const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
    if (token) {
      const { data } = await admin.auth.getUser(token)
      if (data?.user) {
        userId = data.user.id
        accountEmail = data.user.email ?? null
      }
    }

    const { data: row, error } = await admin.from('feedback').insert({
      user_id: userId,
      name: body.name || null,
      email: body.email || accountEmail,
      phone: body.phone || null,
      message: body.message,
      page_url: body.page_url ?? null,
    }).select('id, name, email, phone, message, page_url, created_at').single()
    if (error || !row) {
      console.error('insert feedback error', error)
      return json({ error: 'שמירת הפנייה נכשלה' }, 500)
    }

    let emailed = false
    try {
      const title = body.kind === 'error' ? 'דיווח על טעות באתר' : 'פנייה חדשה מהאתר'
      const rows: Array<[string, string]> = [
        ['שם', row.name || '—'],
        ['טלפון', row.phone || '—'],
        ['מייל', row.email || '—'],
        ['נשלח מהעמוד', row.page_url || '—'],
      ]
      const when = new Date(row.created_at).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem' })
      await sendEmail({
        to: OWNER_EMAIL,
        fromLocal: 'support',
        subject: `📩 ${title}${row.name ? ` — ${row.name}` : ''}`,
        html: `<div dir="rtl" style="font-family:Arial,sans-serif;background:#fff;max-width:600px;margin:0 auto;padding:24px;color:#111;">
<h1 style="color:#b8860b;font-size:22px;">📩 ${escapeHtml(title)}</h1>
<p style="color:#666;font-size:13px;">${escapeHtml(when)}</p>
<div style="background:#faf6ea;border-right:4px solid #b8860b;padding:14px 16px;border-radius:8px;white-space:pre-wrap;font-size:15px;line-height:1.6;">${escapeHtml(row.message)}</div>
<table style="width:100%;border-collapse:collapse;margin-top:16px;">${rows.map(([k, v]) => `<tr><td style="padding:6px 0;color:#666;width:120px;">${escapeHtml(k)}:</td><td style="padding:6px 0;"><strong>${escapeHtml(v)}</strong></td></tr>`).join('')}</table>
${row.email ? `<p style="margin-top:20px;"><a href="mailto:${encodeURIComponent(row.email)}" style="background:#b8860b;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;">להשיב במייל</a></p>` : ''}
<p style="margin-top:20px;font-size:12px;color:#999;">כל הפניות שמורות גם באתר: ${SITE_URL}/admin</p>
</div>`,
        text: `${title}\n${when}\n\n${row.message}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}`,
        label: 'customer-inquiry',
        messageId: `inquiry-${row.id}`,
      })
      emailed = true
    } catch (e) {
      console.error('owner inquiry email failed', e)
    }

    return json({ ok: true, emailed })
  } catch (e) {
    console.error(e)
    return json({ error: 'Server error' }, 500)
  }
})
