import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const contentType = req.headers.get('content-type') || '';

    let payload: unknown = null;
    let rawText = '';

    try {
      rawText = await req.text();
      if (contentType.includes('application/json')) {
        payload = rawText ? JSON.parse(rawText) : null;
      } else if (contentType.includes('application/x-www-form-urlencoded')) {
        const params = new URLSearchParams(rawText);
        payload = Object.fromEntries(params.entries());
      } else {
        try {
          payload = JSON.parse(rawText);
        } catch {
          payload = rawText;
        }
      }
    } catch (e) {
      console.error('grow-webhook: failed to parse body', e);
    }

    const queryParams = Object.fromEntries(url.searchParams.entries());
    const headersObj: Record<string, string> = {};
    req.headers.forEach((v, k) => { headersObj[k] = v; });

    console.log('=== GROW WEBHOOK RECEIVED ===');
    console.log('Method:', req.method);
    console.log('Content-Type:', contentType);
    console.log('Query params:', JSON.stringify(queryParams));
    console.log('Headers:', JSON.stringify(headersObj));
    console.log('Raw body:', rawText);
    console.log('Parsed payload:', JSON.stringify(payload, null, 2));
    console.log('=== END GROW WEBHOOK ===');

    return new Response(
      JSON.stringify({ ok: true, received: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (err) {
    console.error('grow-webhook error:', err);
    return new Response(
      JSON.stringify({ ok: false, error: String(err) }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  }
});
