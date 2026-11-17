// Admin only: confirm a gift card was paid for. Activates it (so it can be
// used at checkout) and emails it to the recipient (+ copy to the buyer).
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@3'
import { sendGiftCardEmails } from '../_shared/gift-card-email.ts'

const BodySchema = z.object({
  gift_card_id: z.string().uuid(),
  action: z.enum(['activate', 'resend', 'cancel']).default('activate'),
})

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

  const auth = req.headers.get('Authorization')
  if (!auth?.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401)
  const { data: userData, error: userErr } = await supabase.auth.getUser(auth.slice(7))
  if (userErr || !userData?.user) return json({ error: 'Unauthorized' }, 401)
  const { data: isAdmin } = await supabase.rpc('has_role', { _user_id: userData.user.id, _role: 'admin' })
  if (!isAdmin) return json({ error: 'Forbidden' }, 403)

  let raw: unknown
  try { raw = await req.json() } catch { return json({ error: 'Invalid JSON' }, 400) }
  const parsed = BodySchema.safeParse(raw)
  if (!parsed.success) return json({ error: 'Invalid input' }, 400)
  const { gift_card_id, action } = parsed.data

  const { data: gc } = await supabase.from('gift_cards').select('*').eq('id', gift_card_id).maybeSingle()
  if (!gc) return json({ error: 'Gift card not found' }, 404)

  if (action === 'cancel') {
    if (gc.status !== 'pending') return json({ error: 'אפשר לבטל רק גיפטקארד שממתין לתשלום' }, 409)
    await supabase.from('gift_cards').update({ status: 'cancelled' }).eq('id', gc.id)
    return json({ ok: true, status: 'cancelled' })
  }

  if (action === 'activate') {
    if (gc.status !== 'pending') return json({ error: 'הגיפטקארד כבר אושר' }, 409)
    const { error } = await supabase.from('gift_cards')
      .update({ status: 'active', delivered_at: new Date().toISOString() })
      .eq('id', gc.id).eq('status', 'pending')
    if (error) return json({ error: 'Activation failed' }, 500)
  } else if (gc.status !== 'active' && gc.status !== 'redeemed') {
    return json({ error: 'אפשר לשלוח שוב רק גיפטקארד שאושר' }, 409)
  }

  try {
    await sendGiftCardEmails(gc)
  } catch (e) {
    console.error('gift card email failed', e)
    return json({ ok: true, status: 'active', emailed: false })
  }
  return json({ ok: true, status: 'active', emailed: true })
})
