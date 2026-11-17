import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { z } from 'npm:zod@3.23.8';

const BodySchema = z.object({
  userImage: z.string().min(1).max(8_000_000),
  scarfImage: z.string().url().max(4_000),
  productTitle: z.string().max(300).optional(),
  productCategories: z.array(z.string().max(100)).max(20).optional(),
  tyingStyle: z.string().max(100).optional(),
  tyingInstructions: z.string().max(2_000).optional(),
});

const DAILY_LIMIT = 1;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  // FROZEN: coming soon — saves credits. Remove this line to re-enable.
  if (true) return new Response(JSON.stringify({ error: 'בקרוב' }), { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });


  try {
    const key = Deno.env.get('LOVABLE_API_KEY');
    if (!key) {
      return new Response(JSON.stringify({ error: 'Missing LOVABLE_API_KEY' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Require authenticated user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'יש להתחבר כדי להשתמש במדידה הוירטואלית' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
      return new Response(JSON.stringify({ error: 'שירות המדידה אינו זמין כרגע' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: 'יש להתחבר כדי להשתמש במדידה הוירטואלית' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const userId = userData.user.id;

    const parsedBody = BodySchema.safeParse(await req.json());
    if (!parsedBody.success) {
      return new Response(JSON.stringify({ error: 'פרטי המדידה אינם תקינים. נסי להעלות תמונה אחרת.' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const { userImage, scarfImage, productTitle, productCategories, tyingStyle, tyingInstructions } = parsedBody.data;

    // Club membership requirement
    const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    // Membership counts only for a confirmed account email
    const userEmail = userData.user.email_confirmed_at ? (userData.user.email ?? '').toLowerCase() : '';
    const { data: isMember } = userEmail
      ? await adminClient.rpc('is_club_member', { _email: userEmail })
      : { data: false };
    if (!isMember) {
      return new Response(JSON.stringify({
        error: 'המדידה הוירטואלית זמינה לחברות מועדון בלבד — הצטרפי למועדון (בחינם) ותוכלי להשתמש בה 💛',
        requiresClub: true,
      }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Daily limit check

    const today = new Date(
      new Date().toLocaleString('en-US', { timeZone: 'Asia/Jerusalem' }),
    ).toISOString().slice(0, 10);

    const { data: usageRow } = await adminClient
      .from('virtual_tryon_usage')
      .select('count')
      .eq('user_id', userId)
      .eq('usage_date', today)
      .maybeSingle();

    const currentCount = usageRow?.count ?? 0;
    if (currentCount >= DAILY_LIMIT) {
      return new Response(JSON.stringify({
        error: `הגעת למקסימום ${DAILY_LIMIT} מדידות להיום. נסי שוב מחר 🌙`,
        limitReached: true,
      }), {
        status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    await adminClient
      .from('virtual_tryon_usage')
      .upsert(
        { user_id: userId, usage_date: today, count: currentCount + 1, updated_at: new Date().toISOString() },
        { onConflict: 'user_id,usage_date' },
      );

    const isFallingEnds = tyingStyle === 'זנבות נופלים';
    const tyingBlock = tyingInstructions
      ? `\n\nTYING STYLE — REQUIRED: "${tyingStyle ?? 'classic'}".\n${tyingInstructions}\nThe final wrap must clearly match this tying style.${isFallingEnds ? '\nFINAL GEOMETRY CHECK BEFORE OUTPUT: count one woman, one head, one face, one scarf, one nape knot, and exactly two separate downward fabric ends. If any count differs, correct the image before returning it. The two ends are fabric attached to the same scarf—not hair, arms, faces, or duplicated body parts.' : ''}`
      : '';

    const prompt = `You are a virtual try-on engine for headscarves (mitpachat / tichel).

INPUT:
- IMAGE 1 = the customer (a woman). This is the PERSON.
- IMAGE 2 = the EXACT product to place on her head: a headscarf called "${productTitle ?? 'mitpachat'}"${productCategories?.length ? ` (categories: ${productCategories.join(', ')})` : ''}.

ABSOLUTE RULES — do not deviate:
1. The scarf in the output MUST be a faithful, identical copy of the scarf in IMAGE 2. Match it precisely:
   - Same exact COLORS (every color, in the same proportions).
   - Same exact PATTERN / print / motifs / stripes / embroidery / sequins / texture.
   - Same FABRIC type and sheen (silk vs cotton vs velvet vs knit, matte vs shiny).
   - Same overall STYLE and visible decorations (fringes, ties, volume, layers).
   Do NOT invent a different scarf. Do NOT change the color. Do NOT swap the pattern. Do NOT generate a generic scarf. If unsure, copy IMAGE 2 literally.
2. Keep the woman from IMAGE 1 fully intact: same face, same facial features, same skin tone, same expression, same earrings, same neckline/shoulders, same background and lighting. Change ONLY the hair/head covering area — wrap the scarf from IMAGE 2 on her head in a natural, modest, well-tied way (Jewish religious style) with realistic folds, shadows and lighting that match IMAGE 1.
3. Photorealistic result. No cartoon, no illustration, no watermark, no text overlay.
4. EXACTLY ONE person, ONE head and ONE face in the output. Never duplicate, mirror, clone or repeat the face, head, hair or scarf. No second head, no reflected/mirrored copy of any body part, no extra limbs. Keep the original photo orientation and framing exactly as in IMAGE 1.
5. The scarf must be anatomically correct: it sits on the head only, follows the real shape of the skull, and never covers the eyes, nose, mouth or chin. Fabric that hangs must fall downward naturally with gravity — no floating fabric, no symmetric "wings", no fabric shapes that look like another head.${tyingBlock}

Then, in addition to the image, write a short, warm styling recommendation in HEBREW (3-5 sentences): whether this specific scarf flatters her${tyingStyle ? ` in the "${tyingStyle}" tying style` : ''}, suitable occasions, and matching jewelry/clothing. Refer to the actual colors and pattern of the scarf in IMAGE 2.

Return BOTH the generated image and the Hebrew text.`;

    const upstream = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-3.1-flash-image-preview',
        modalities: ['image', 'text'],
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: userImage } },
              { type: 'image_url', image_url: { url: scarfImage } },
            ],
          },
        ],
      }),
    });

    if (!upstream.ok) {
      const errText = await upstream.text();
      console.error('Gateway error', upstream.status, errText);
      // Refund usage on upstream failure
      await adminClient
        .from('virtual_tryon_usage')
        .upsert(
          { user_id: userId, usage_date: today, count: currentCount, updated_at: new Date().toISOString() },
          { onConflict: 'user_id,usage_date' },
        );
      const status = upstream.status === 429 ? 429 : upstream.status === 402 ? 503 : 500;
      const msg = upstream.status === 429
        ? 'יותר מדי בקשות, נסי שוב בעוד רגע'
        : upstream.status === 402
        ? 'השירות לא זמין כרגע, נסי שוב מאוחר יותר 🙏'
        : 'שגיאה ביצירת תמונה';
      return new Response(JSON.stringify({ error: msg }), {
        status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const data = await upstream.json();
    const message = data?.choices?.[0]?.message ?? {};
    const text: string = typeof message.content === 'string' ? message.content : '';
    const images: Array<{ image_url?: { url?: string } }> = message.images || [];
    const imageUrl = images[0]?.image_url?.url || null;

    if (!imageUrl) {
      console.error('No image in response', JSON.stringify(data).slice(0, 500));
      // Refund usage
      await adminClient
        .from('virtual_tryon_usage')
        .upsert(
          { user_id: userId, usage_date: today, count: currentCount, updated_at: new Date().toISOString() },
          { onConflict: 'user_id,usage_date' },
        );
      return new Response(JSON.stringify({ error: 'המודל לא החזיר תמונה, נסי תמונה אחרת' }), {
        status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({
      image: imageUrl,
      recommendation: text,
      remaining: DAILY_LIMIT - currentCount - 1,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
