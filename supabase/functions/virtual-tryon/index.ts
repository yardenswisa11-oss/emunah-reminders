import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

interface Body {
  userImage: string; // data URL or https URL
  scarfImage: string; // https URL
  productTitle?: string;
  productCategories?: string[];
  tyingStyle?: string;
  tyingInstructions?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const key = Deno.env.get('LOVABLE_API_KEY');
    if (!key) {
      return new Response(JSON.stringify({ error: 'Missing LOVABLE_API_KEY' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { userImage, scarfImage, productTitle, productCategories, tyingStyle, tyingInstructions } = (await req.json()) as Body;
    if (!userImage || !scarfImage) {
      return new Response(JSON.stringify({ error: 'userImage ו-scarfImage נדרשים' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const tyingBlock = tyingInstructions
      ? `\n\nTYING STYLE — REQUIRED: "${tyingStyle ?? 'classic'}".\n${tyingInstructions}\nThe final wrap must clearly match this tying style.`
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
3. Photorealistic result. No cartoon, no illustration, no watermark, no text overlay.${tyingBlock}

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
      const status = upstream.status === 429 || upstream.status === 402 ? upstream.status : 500;
      const msg = upstream.status === 429
        ? 'יותר מדי בקשות, נסי שוב בעוד רגע'
        : upstream.status === 402
        ? 'נגמרו הקרדיטים של ה-AI'
        : 'שגיאה ביצירת תמונה';
      return new Response(JSON.stringify({ error: msg, detail: errText }), {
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
      return new Response(JSON.stringify({ error: 'המודל לא החזיר תמונה, נסי תמונה אחרת' }), {
        status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ image: imageUrl, recommendation: text }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
