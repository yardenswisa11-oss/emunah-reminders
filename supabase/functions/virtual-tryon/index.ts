import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

interface Body {
  userImage: string; // data URL or https URL
  scarfImage: string; // https URL
  productTitle?: string;
  productCategories?: string[];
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

    const { userImage, scarfImage, productTitle, productCategories } = (await req.json()) as Body;
    if (!userImage || !scarfImage) {
      return new Response(JSON.stringify({ error: 'userImage ו-scarfImage נדרשים' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const prompt = `אתה מעצב אופנה צנועה מומחה למטפחות ראש.
קיבלת שתי תמונות: התמונה הראשונה היא של אישה (לקוחה), והתמונה השנייה היא של מטפחת ראש בשם "${productTitle ?? 'מטפחת'}"${productCategories?.length ? ` בקטגוריות: ${productCategories.join(', ')}` : ''}.

משימה:
1. צור תמונה חדשה ופוטוריאליסטית של האישה מהתמונה הראשונה כשהיא חובשת בדיוק את המטפחת מהתמונה השנייה. שמור על פניה, מבנה הראש וגוון העור שלה — שנה רק את כיסוי הראש. הקפד שהמטפחת תיראה טבעית, חבושה כראוי, עם קפלים אמיתיים ותאורה תואמת.
2. כתוב המלצת סטיילינג קצרה ומזמינה בעברית (3-5 משפטים): האם המטפחת מתאימה לה, לאיזה אירוע היא מתאימה, ואיזה תכשיטים/לבוש משלימים.

החזר את התמונה והטקסט יחד.`;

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
