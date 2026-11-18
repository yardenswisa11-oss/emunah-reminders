import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@3'
import { sendTemplateEmail } from '../_shared/transactional-email-templates/send-email.ts'

const BodySchema = z.object({
  email: z.string().trim().email().max(255),
  source: z.enum(['popup', 'footer', 'checkout', 'gift_card']).default('popup'),
})

const DISCOUNT_CODE = 'WELCOME10'
const TEMPLATE_NAME = 'newsletter-welcome'
// Name stored in the email send log (kept from the earlier sending setup).
const LOG_TEMPLATE_NAME = 'newsletter_welcome'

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
      const logRow = async (status: 'sent' | 'suppressed' | 'failed', errorMessage?: string) => {
        const { error } = await supabase.from('email_send_log').insert({
          message_id: null,
          template_name: LOG_TEMPLATE_NAME,
          recipient_email: email,
          status,
          error_message: errorMessage ?? null,
        })
        if (error) console.error('email_send_log insert failed', { code: error.code, message: error.message })
      }
      try {
        const result = await sendTemplateEmail(TEMPLATE_NAME, email, {
          templateData: { email, code: DISCOUNT_CODE },
          idempotencyKey: `welcome:${subscriberId}`,
        })
        if (result.sent) {
          await logRow('sent')
          const { error: updErr } = await supabase
            .from('newsletter_subscribers')
            .update({ welcome_sent_at: new Date().toISOString() })
            .eq('id', subscriberId!)
          if (updErr) console.error('welcome_sent_at update failed', { code: updErr.code, message: updErr.message })
        } else {
          await logRow('suppressed')
        }
      } catch (sendErr) {
        const msg = sendErr instanceof Error ? sendErr.message : String(sendErr)
        console.error('welcome email send failed', msg)
        await logRow('failed', msg.slice(0, 1000))
      }
    }

    return new Response(JSON.stringify({ ok: true, code: DISCOUNT_CODE }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (e) {
    console.error(e)
    return new Response(JSON.stringify({ error: 'Server error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
