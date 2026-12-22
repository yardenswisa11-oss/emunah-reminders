import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@3'
import { mayUseClubCoupon } from '../_shared/clubCoupon.ts'
import { acceptsAffiliateCoupon } from '../_shared/affiliateCoupon.ts'
import { couponSubtotal } from '../_shared/pricing.ts'
import { hasClubMailboxProof } from '../_shared/clubMailboxProof.ts'

const BodySchema = z.object({
  code: z.string().trim().min(1).max(50),
  subtotal: z.number().min(0),
  /** part of the order a discount code may apply to (items outside the launch promo) */
  eligible_subtotal: z.number().min(0).optional(),
  volume_subtotal: z.number().min(0).optional(),
  launch_subtotal: z.number().min(0).optional(),
  email: z.string().trim().email().max(255).optional(),
})

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const parsed = BodySchema.safeParse(await req.json())
    if (!parsed.success) {
      return new Response(JSON.stringify({ valid: false, message: 'קלט לא תקין' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    const code = parsed.data.code.toUpperCase()
    const subtotal = parsed.data.subtotal
    const email = parsed.data.email?.toLowerCase()
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    // Gift card?
    if (code.startsWith('GIFT-')) {
      const { data: gc } = await supabase
        .from('gift_cards')
        .select('code, balance, status')
        .eq('code', code)
        .maybeSingle()
      if (!gc) return ok({ valid: false, message: 'גיפטקארד לא קיים' })
      if (gc.status === 'pending') {
        return ok({ valid: false, message: 'הגיפטקארד עדיין לא הופעל — הוא יופעל אחרי אישור התשלום' })
      }
      if (gc.status !== 'active' || Number(gc.balance) <= 0) {
        return ok({ valid: false, message: 'הגיפטקארד מומש במלואו' })
      }
      const balance = Number(gc.balance)
      const apply = Math.min(balance, subtotal)
      return ok({
        valid: true, type: 'gift_card', code: gc.code,
        amount: apply, balance,
        message: `יתרה ₪${balance.toFixed(2)} — יוחל ₪${apply.toFixed(2)}`,
      })
    }

    // Discount code
    const { data: dc } = await supabase
      .from('discount_codes')
      .select('*')
      .eq('code', code)
      .eq('active', true)
      .maybeSingle()
    if (!dc) return ok({ valid: false, message: 'קוד לא קיים או לא פעיל' })
    let isMember = false
    if (dc.club_owner_email) {
      const token = req.headers.get('Authorization')?.replace(/^Bearer /, '') ?? ''
      const [{ data: userData, error: userError }, { data: claimData, error: claimError }] = await Promise.all([
        supabase.auth.getUser(token), supabase.auth.getClaims(token),
      ])
      if (userError || claimError || !email || !hasClubMailboxProof(userData.user, claimData?.claims ?? null, email)) {
        return ok({ valid: false, message: 'יש לאמת את המייל בקוד בקופה לפני שימוש בקופון מועדון אישי' })
      }
      const { data: member } = await supabase.rpc('is_club_member', { _email: dc.club_owner_email })
      isMember = member === true
    }
    if (!mayUseClubCoupon(code, dc.club_owner_email, isMember, email)) return ok({ valid: false, message: 'הקופון האישי תקף רק עם המייל שאיתו נרשמת למועדון' })
    if (dc.expires_at && new Date(dc.expires_at) < new Date()) {
      return ok({ valid: false, message: 'הקוד פג תוקף' })
    }
    if (dc.max_uses && dc.used_count >= dc.max_uses) {
      return ok({ valid: false, message: 'הקוד מוצה' })
    }
    if (dc.min_order_amount && subtotal < Number(dc.min_order_amount)) {
      return ok({ valid: false, message: `נדרשת הזמנה מעל ₪${Number(dc.min_order_amount).toFixed(0)}` })
    }
    const orderEmail = email
    if (dc.first_order_only && orderEmail) {
      const { count } = await supabase
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .ilike('customer_email', orderEmail)
      if ((count ?? 0) > 0) {
        return ok({ valid: false, message: 'הקוד תקף רק להזמנה ראשונה' })
      }
    }
    // Display only — place-order recomputes the real discount from the database.
    const eligible = Math.min(subtotal, couponSubtotal(parsed.data.eligible_subtotal ?? subtotal, parsed.data.launch_subtotal ?? 0, dc.discount_scope, parsed.data.volume_subtotal ?? 0))
    if (['launch_only', 'launch_and_volume'].includes(dc.discount_scope) && eligible <= 0) {
      return ok({ valid: false, message: dc.discount_scope === 'launch_and_volume' ? 'הקופון חל על נפחים ועל מטפחות הערב שבמבצע 20%' : 'הקופון חל רק על מטפחות הערב שבמבצע 20%' })
    }
    if (!acceptsAffiliateCoupon(eligible, dc.affiliate_id)) {
      return ok({ valid: false, message: 'קוד ההנחה לא חל על מטפחות במבצע ההשקה — הוסיפי מוצר שלא במבצע' })
    }
    let discount = 0
    if (dc.percent_off) discount = Math.round(eligible * (dc.percent_off / 100) * 100) / 100
    if (dc.amount_off) discount = Math.max(discount, Number(dc.amount_off))
    discount = Math.min(discount, eligible)
    return ok({
      valid: true, type: 'discount', code: dc.code,
      amount: discount,
      discount_scope: dc.discount_scope,
      percent_off: dc.percent_off ?? null,
      amount_off: dc.amount_off ?? null,
      message: dc.percent_off
        ? `${dc.percent_off}% ${dc.discount_scope === "launch_and_volume" ? "הנחה על נפחים והנחה נוספת על מטפחות הערב לאחר הנחת 20%" : dc.discount_scope === "launch_only" ? "הנחה נוספת על מטפחות הערב לאחר הנחת 20%" : "הנחה על מוצרים שלא במבצע"} — חיסכון ₪${discount.toFixed(2)}`
        : `הנחה ₪${discount.toFixed(2)}`,
    })
  } catch (e) {
    console.error(e)
    return ok({ valid: false, message: 'שגיאה זמנית' }, 500)
  }
})

function ok(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}
