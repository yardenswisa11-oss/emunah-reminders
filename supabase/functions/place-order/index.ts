// Creates a shop order. Every price, discount, gift card amount and shipping
// fee is recalculated here from the database — nothing the browser sends
// about money is trusted. Emails go out only for the order created here.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@3'
import { computeOrderTotals, isBogoCategory, isVolumeCategory, isLaunchCategory, isSaleTagged, launchUnitPrice, LAUNCH_PERCENT, SALE_PRICE, type PricedLine } from '../_shared/pricing.ts'
import { sendCustomerConfirmation, sendOwnerOrderEmail } from '../_shared/order-emails.ts'
import { mayUseClubCoupon } from '../_shared/clubCoupon.ts'
import { hasClubMailboxProof } from '../_shared/clubMailboxProof.ts'
import { resolveOrderAffiliate } from '../_shared/affiliateCoupon.ts'
import { orderLinePhotoUrl } from '../_shared/variantPhoto.ts'

const BodySchema = z.object({
  items: z.array(z.object({
    product_id: z.string().uuid(),
    variant_id: z.string().min(1).max(80),
    quantity: z.number().int().min(1).max(50),
  })).min(1).max(40),
  customer: z.object({
    name: z.string().trim().min(1).max(120),
    email: z.string().trim().email().max(255),
    phone: z.string().trim().max(40).regex(/^[\d+\-\s()]+$/).refine((v) => { const d = v.replace(/\D/g, ''); return d.length >= 9 && d.length <= 15 }),
    address: z.string().trim().min(1).max(250),
    city: z.string().trim().min(1).max(100),
    zip: z.string().trim().max(20).optional().default(''),
    notes: z.string().trim().max(1000).optional().default(''),
  }),
  delivery_preference: z.enum(['courier', 'registered_mail']).default('courier'),
  expected_club_discount: z.number().finite().nonnegative().optional(),
  claim_club_discount: z.boolean().default(false),
  discount_code: z.string().trim().max(50).optional(),
  gift_card_code: z.string().trim().max(50).optional(),
  affiliate_ref: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,40}$/).optional(),
  request_key: z.string().uuid().optional(),
  affiliate_campaign: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,40}$/).optional(),
})

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  let raw: unknown
  try { raw = await req.json() } catch { return json({ error: 'Invalid JSON' }, 400) }
  const parsed = BodySchema.safeParse(raw)
  if (!parsed.success) return json({ error: 'קלט לא תקין', details: parsed.error.flatten().fieldErrors }, 400)
  const body = parsed.data
  const email = body.customer.email.toLowerCase()

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceKey) return json({ error: 'התשלום אינו זמין כרגע' }, 503)
  const supabase = createClient(supabaseUrl, serviceKey)

  // The same checkout submission (double click, retry on a slow connection)
  // returns the order it already created instead of reserving stock twice.
  const findSubmitted = async () => {
    if (!body.request_key) return null
    const { data } = await supabase.from('orders').select('order_number, total')
      .eq('request_key', body.request_key).neq('payment_status', 'failed').maybeSingle()
    return data ? json({ ok: true, order_number: data.order_number, total: Number(data.total), duplicate: true }) : null
  }
  const alreadySubmitted = await findSubmitted()
  if (alreadySubmitted) return alreadySubmitted

  // Optional signed-in customer (verified, not decoded).
  let userId: string | null = null
  let mailboxVerified = false
  const auth = req.headers.get('Authorization')
  if (auth?.startsWith('Bearer ')) {
    const [{ data, error: userError }, { data: claimData, error: claimsError }] = await Promise.all([
      supabase.auth.getUser(auth.slice(7)), supabase.auth.getClaims(auth.slice(7)),
    ])
    userId = data?.user?.id ?? null
    mailboxVerified = !userError && !claimsError && hasClubMailboxProof(data.user, claimData?.claims ?? null, email)
  }
  if ((body.claim_club_discount || (body.expected_club_discount ?? 0) > 0) && !mailboxVerified) {
    return json({ error: 'יש לאמת את המייל בקוד בקופה כדי לקבל את הנחת המועדון.', refresh_club_discount: true }, 403)
  }

  // ---- Load products from the database ----
  const productIds = [...new Set(body.items.map((i) => i.product_id))]
  const { data: products, error: prodErr } = await supabase
    .from('products')
    .select('id, title, price, product_type, tags, active, deleted_at, product_images(url, position, alt_text), product_variants(id, title, stock, options)')
    .in('id', productIds)
  if (prodErr) { console.error(prodErr); return json({ error: 'שגיאה בטעינת המוצרים' }, 500) }
  const byId = new Map((products ?? []).map((p: any) => [p.id, p]))

  const lines: PricedLine[] = []
  const itemRows: any[] = []
  for (const it of body.items) {
    const p: any = byId.get(it.product_id)
    if (!p || !p.active || p.deleted_at) return json({ error: 'אחד המוצרים בעגלה כבר לא זמין' }, 409)
    const variants: any[] = p.product_variants ?? []
    let variantId: string | null = null
    let variantTitle: string | null = null
    let chosenVariant: any = null
    if (it.variant_id === `${p.id}::default` && variants.length === 0) {
      variantTitle = 'Default'
    } else {
      const v = variants.find((x) => x.id === it.variant_id)
      if (!v) return json({ error: `הצבע שבחרת ל"${p.title}" כבר לא זמין` }, 409)
      if ((v.stock ?? 0) < it.quantity) {
        return json({ error: `נותרו רק ${Math.max(0, v.stock ?? 0)} יחידות של "${p.title}"` }, 409)
      }
      variantId = v.id
      variantTitle = v.title
      chosenVariant = v
    }
    const isSale = isSaleTagged(p.product_type) || isSaleTagged(p.tags)
    const unitPrice = isSale ? SALE_PRICE : Number(p.price)
    const isLaunch = !isSale && isLaunchCategory(p.product_type)
    lines.push({ unitPrice, quantity: it.quantity, isSale, isLaunch, isVolume: isVolumeCategory(p.product_type), isBogo: isBogoCategory(p.product_type) })
    const imageUrl = orderLinePhotoUrl(p.product_images, chosenVariant)
    itemRows.push({
      product_id: p.id, variant_id: variantId, title: p.title, variant_title: variantTitle,
      price: isLaunch ? launchUnitPrice(unitPrice) : unitPrice, quantity: it.quantity, image_url: imageUrl,
    })
  }

  // ---- Club, discount code, gift card, shipping ----
  const [{ data: isMember, error: clubError }, { data: ship }] = await Promise.all([
    body.claim_club_discount && mailboxVerified
      ? supabase.rpc('first_purchase_club_eligible', { _email: email })
      : Promise.resolve({ data: false, error: null }),
    supabase.from('shipping_settings').select('flat_rate, free_shipping_threshold').limit(1).maybeSingle(),
  ])
  if (clubError) return json({ error: 'לא ניתן לבדוק את הנחת המועדון כרגע' }, 503)

  let dc: any = null
  if (body.discount_code) {
    const code = body.discount_code.toUpperCase()
    const { data } = await supabase.from('discount_codes').select('*').eq('code', code).eq('active', true).maybeSingle()
    if (!data) return json({ error: 'קוד ההנחה לא קיים או לא פעיל' }, 409)
    let ownerIsMember = false
    if (data.club_owner_email) {
      if (!mailboxVerified) return json({ error: 'יש לאמת את המייל בקוד לפני שימוש בקופון מועדון אישי' }, 403)
      const { data: m } = await supabase.rpc('is_club_member', { _email: data.club_owner_email })
      ownerIsMember = m === true
    }
    if (!mayUseClubCoupon(code, data.club_owner_email, ownerIsMember, email)) return json({ error: 'הקופון האישי תקף רק עם המייל שאיתו נרשמת למועדון' }, 403)
    if (data.expires_at && new Date(data.expires_at) < new Date()) return json({ error: 'קוד ההנחה פג תוקף' }, 409)
    if (data.max_uses && data.used_count >= data.max_uses) return json({ error: 'קוד ההנחה מוצה' }, 409)
    if (data.first_order_only) {
      const { count } = await supabase.from('orders').select('id', { count: 'exact', head: true }).ilike('customer_email', email)
      if ((count ?? 0) > 0) return json({ error: 'קוד ההנחה תקף רק להזמנה ראשונה' }, 409)
    }
    dc = data
  }

  let gc: any = null
  if (body.gift_card_code) {
    const code = body.gift_card_code.toUpperCase()
    const { data } = await supabase.from('gift_cards').select('code, balance, status').eq('code', code).maybeSingle()
    if (!data || data.status !== 'active' || Number(data.balance) <= 0) {
      return json({ error: 'הגיפטקארד לא פעיל או שמומש במלואו' }, 409)
    }
    gc = data
  }

  const totals = computeOrderTotals({
    lines,
    isClubMember: Boolean(isMember),
    discountCode: dc ? { percent_off: dc.percent_off, amount_off: dc.amount_off, min_order_amount: dc.min_order_amount, discount_scope: dc.discount_scope } : null,
    giftCardBalance: gc ? Number(gc.balance) : 0,
    shipping: {
      flat_rate: ship ? Number(ship.flat_rate) : 35,
      free_shipping_threshold: ship?.free_shipping_threshold != null ? Number(ship.free_shipping_threshold) : 450,
    },
  })
  // A qualifying 2+1 group replaces launch pricing on any multiply-tagged scarf.
  if (totals.bogoFreeQuantity > 0) {
    lines.forEach((line, index) => {
      const row = itemRows[index];
      if (line.isBogo && row) row.price = line.unitPrice;
    });
  }
  if (dc && !totals.codeApplies) {
    return json({ error: `קוד ההנחה דורש הזמנה מעל ₪${Number(dc.min_order_amount).toFixed(0)}` }, 409)
  }
  if (body.expected_club_discount != null && Math.abs(body.expected_club_discount - totals.clubDiscount) > 0.01) {
    return json({ error: 'הזכאות להנחת המועדון השתנתה. בדקי את הסכום המעודכן לפני שליחת ההזמנה.', refresh_club_discount: true }, 409)
  }

  // ---- Take the gift card amount first (atomic) ----
  if (gc && totals.giftAmount > 0) {
    const { data: ok } = await supabase.rpc('redeem_gift_card', { _code: gc.code, _amount: totals.giftAmount })
    if (!ok) return json({ error: 'יתרת הגיפטקארד השתנתה, נסי שוב' }, 409)
  }
  const restoreGift = async () => {
    if (gc && totals.giftAmount > 0) await supabase.rpc('restore_gift_card', { _code: gc.code, _amount: totals.giftAmount })
  }

  const c = body.customer
  const shippingAddressText = `${c.address}, ${c.city}${c.zip ? ` (${c.zip})` : ''}`
  const notes = [
    totals.promoDiscount > 0 ? `מבצע השקה ${LAUNCH_PERCENT}% — ${totals.quantity} פריטים, הנחה ₪${totals.promoDiscount.toFixed(0)}` : null,
    totals.bogoDiscount > 0 ? `מבצע 2+1 — ${totals.bogoFreeQuantity} מטפחות במתנה, הנחה ₪${totals.bogoDiscount.toFixed(0)}` : null,
    totals.clubDiscount > 0 ? `הנחת מועדון 10% לקנייה הראשונה — ₪${totals.clubDiscount.toFixed(0)}` : null,
    'תשלום: בקישור שנשלח בווצאפ',
    c.notes || null,
  ].filter(Boolean).join('\n')

  let affiliateId: string | null = null
  let linkAffiliateId: string | null = null
  if (body.affiliate_ref) {
    const { data: aff } = await supabase.from('affiliates').select('id').eq('slug', body.affiliate_ref).eq('active', true).maybeSingle()
    linkAffiliateId = aff?.id ?? null
    affiliateId = linkAffiliateId
  }

  // A validated coupon's active owner wins over an incoming link. One order,
  // one affiliate_id: existing statistics never count the same purchase twice.
  if (dc?.affiliate_id) {
    const { data: couponAffiliate, error: affiliateError } = await supabase.from('affiliates').select('id').eq('id', dc.affiliate_id).eq('active', true).maybeSingle()
    if (affiliateError) { await restoreGift(); return json({ error: 'לא ניתן לבדוק את שיוך הקופון כרגע' }, 503) }
    affiliateId = resolveOrderAffiliate(couponAffiliate?.id ?? null, affiliateId)
  }
  // Keep the category only when the link and the final order owner are the
  // same affiliate. A different coupon owner never inherits another's campaign.
  const affiliateCampaign = affiliateId !== null && affiliateId === linkAffiliateId ? (body.affiliate_campaign ?? null) : null

  const { data: order, error: orderErr } = await supabase.from('orders').insert({
    affiliate_id: affiliateId,
    affiliate_campaign: affiliateCampaign,
    request_key: body.request_key ?? null,
    user_id: userId,
    customer_name: c.name,
    customer_email: c.email,
    customer_phone: c.phone || null,
    shipping_address: { address: c.address, city: c.city, zip: c.zip },
    subtotal: totals.promoSubtotal,
    shipping: totals.shipping,
    total: totals.total,
    delivery_preference: body.delivery_preference,
    discount_code: totals.clubDiscount > 0 ? (dc?.code ?? 'CLUB10') : (dc?.code ?? null),
    discount_amount: totals.codeDiscount + totals.clubDiscount,
    club_discount_amount: totals.clubDiscount,
    gift_card_code: gc?.code ?? null,
    gift_card_amount: totals.giftAmount,
    notes,
  }).select('id, order_number').single()
  if (orderErr || !order) {
    console.error('order insert failed', orderErr)
    await restoreGift()
    if (orderErr?.code === '23505') {
      const raced = await findSubmitted()
      if (raced) return raced
    }
    if (orderErr?.message?.includes('CLUB_FIRST_PURCHASE_ONLY')) {
      return json({ error: 'הנחת המועדון תקפה לקנייה הראשונה בלבד. עדכני את הסכום ונסי שוב.', refresh_club_discount: true }, 409)
    }
    return json({ error: 'יצירת ההזמנה נכשלה' }, 500)
  }

  const { error: itemsErr } = await supabase.from('order_items').insert(itemRows.map((r) => ({ ...r, order_id: order.id })))
  if (itemsErr) {
    console.error('order items insert failed', itemsErr)
    await supabase.from('orders').update({ payment_status: 'failed', notes: `${notes}\n[נכשלה שמירת הפריטים]` }).eq('id', order.id)
    await restoreGift()
    return json({ error: 'יצירת ההזמנה נכשלה' }, 500)
  }

  // ---- Take the quantities out of stock (atomic, all-or-nothing) ----
  const { error: stockErr } = await supabase.rpc('reserve_order_stock', { _order_id: order.id })
  if (stockErr) {
    console.error('stock reservation failed', stockErr)
    await supabase.from('order_items').delete().eq('order_id', order.id)
    await supabase.from('orders').delete().eq('id', order.id)
    await restoreGift()
    const soldOut = String(stockErr.message ?? '').includes('out_of_stock')
    return json({ error: soldOut ? 'אחד הפריטים אזל מהמלאי ממש עכשיו — רענני את העגלה ונסי שוב' : 'יצירת ההזמנה נכשלה' }, soldOut ? 409 : 500)
  }

  const emailItems = itemRows.map((r) => ({ title: r.title, variantTitle: r.variant_title, quantity: r.quantity, price: r.price, imageUrl: r.image_url }))

  // ---- Tell the owner, so she can send the payment link on WhatsApp ----
  try {
    await sendOwnerOrderEmail({
      orderNumber: String(order.order_number), total: totals.total,
      customerName: c.name, customerPhone: c.phone, customerEmail: c.email,
      shippingAddress: shippingAddressText, customerNotes: c.notes, items: emailItems,
    })
  } catch (e) {
    console.error('owner order email failed', e)
    await supabase.from('orders').update({ payment_status: 'failed', notes: `${notes}\n[שליחת ההזמנה לבעלת החנות נכשלה]` }).eq('id', order.id)
    await restoreGift()
    return json({ error: 'שליחת ההזמנה נכשלה, נסי שוב או צרי קשר' }, 502)
  }

  if (dc) {
    await supabase.from('discount_codes').update({ used_count: (dc.used_count ?? 0) + 1 }).eq('id', dc.id)
  }

  try {
    await sendCustomerConfirmation({
      orderNumber: String(order.order_number), customerName: c.name, customerEmail: c.email,
      customerPhone: c.phone, shippingAddress: shippingAddressText,
      subtotal: totals.promoSubtotal, shipping: totals.shipping,
      discount: totals.codeDiscount + totals.clubDiscount, giftAmount: totals.giftAmount,
      total: totals.total, items: emailItems,
    })
  } catch (e) {
    console.error('customer confirmation failed', e)
  }

  return json({ ok: true, order_number: order.order_number, total: totals.total })
})
