import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@3'

const BodySchema = z.object({
  amount: z.number().min(50).max(2000),
  sender_name: z.string().trim().min(1).max(80),
  sender_email: z.string().trim().email().max(255).optional(),
  recipient_name: z.string().trim().min(1).max(80),
  recipient_email: z.string().trim().email().max(255),
  message: z.string().trim().max(500).optional(),
  delivery_date: z.string().optional(),
  delivery_method: z.enum(['email_and_pdf', 'email', 'pdf']).default('email_and_pdf'),
})

function randomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let s = 'GIFT-'
  for (let i = 0; i < 10; i++) s += chars[Math.floor(Math.random() * chars.length)]
  return s
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const parsed = BodySchema.safeParse(await req.json())
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: 'Invalid input', details: parsed.error.flatten() }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    const body = parsed.data
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    // Generate unique code (retry up to 5 times)
    let code = randomCode()
    for (let i = 0; i < 5; i++) {
      const { data: exists } = await supabase
        .from('gift_cards')
        .select('id')
        .eq('code', code)
        .maybeSingle()
      if (!exists) break
      code = randomCode()
    }

    const { data: gc, error } = await supabase
      .from('gift_cards')
      .insert({
        code,
        amount: body.amount,
        balance: body.amount,
        sender_name: body.sender_name,
        sender_email: body.sender_email ?? null,
        recipient_name: body.recipient_name,
        recipient_email: body.recipient_email,
        message: body.message ?? null,
        delivery_date: body.delivery_date ?? null,
        delivery_method: body.delivery_method,
        status: 'pending',
      })
      .select('id, code, amount')
      .single()

    if (error) {
      console.error('insert gift_card error', error)
      return new Response(JSON.stringify({ error: 'Failed to create gift card' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ ok: true, gift_card: gc }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (e) {
    console.error(e)
    return new Response(JSON.stringify({ error: 'Server error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
