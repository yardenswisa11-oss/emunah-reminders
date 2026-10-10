// Halacha consultation chat — streams answers from Lovable AI Gateway
// With per-user daily rate limit (10 messages/day)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const DAILY_LIMIT = 1;

const SYSTEM_PROMPT = `אתה יועץ הלכתי דובר עברית. תפקידך לעזור למשתמשים להבין נושאים בהלכה היהודית.

הנחיות חשובות:
- ענה תמיד בעברית, בשפה ברורה ונעימה.
- ענה בקצרה וממוקד (עד 4-6 שורות), אלא אם המשתמש מבקש הרחבה.
- ציין מקורות כשאפשר (שולחן ערוך, משנה ברורה, ילקוט יוסף, רמב"ם וכו').
- כשרלוונטי — ציין הבדלים בין מנהגי ספרדים ואשכנזים.
- בכל תשובה הוסף בסוף הערה: "💡 לפסיקה למעשה — התייעצי עם רב מוסמך".
- אם השאלה אינה הלכתית, הפנה אותה בעדינות חזרה לנושאי הלכה.
- אל תמציא מקורות. אם אינך בטוח — אמור זאת.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // FROZEN: coming soon — saves credits. Remove this line to re-enable.
  if (true) return new Response(JSON.stringify({ error: "בקרוב" }), { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  try {
    // Require authenticated user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "יש להתחבר כדי לשאול את הרב" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) {
      return new Response(
        JSON.stringify({ error: "יש להתחבר כדי לשאול את הרב" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    const userId = userData.user.id;

    const { messages } = await req.json();
    if (!Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: "messages array required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check & increment daily usage using service role
    const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const today = new Date(
      new Date().toLocaleString("en-US", { timeZone: "Asia/Jerusalem" }),
    ).toISOString().slice(0, 10);

    const { data: usageRow } = await adminClient
      .from("halacha_chat_usage")
      .select("count")
      .eq("user_id", userId)
      .eq("usage_date", today)
      .maybeSingle();

    const currentCount = usageRow?.count ?? 0;
    if (currentCount >= DAILY_LIMIT) {
      return new Response(
        JSON.stringify({
          error: `הגעת למקסימום ${DAILY_LIMIT} שאלות להיום. נסי שוב מחר 🌙`,
        }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    await adminClient
      .from("halacha_chat_usage")
      .upsert(
        { user_id: userId, usage_date: today, count: currentCount + 1, updated_at: new Date().toISOString() },
        { onConflict: "user_id,usage_date" },
      );

    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "LOVABLE_API_KEY missing" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Trim history to last 6 messages to save tokens
    const trimmed = messages.slice(-6);

    const upstream = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        stream: true,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...trimmed,
        ],
      }),
    });

    if (upstream.status === 429) {
      return new Response(
        JSON.stringify({ error: "יותר מדי בקשות. נסי שוב בעוד רגע." }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    if (upstream.status === 402) {
      return new Response(
        JSON.stringify({ error: "הרב לא זמין כרגע, נסי שוב מאוחר יותר 🙏" }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    if (!upstream.ok || !upstream.body) {
      const text = await upstream.text().catch(() => "");
      console.error("AI gateway error:", upstream.status, text);
      return new Response(
        JSON.stringify({ error: "שגיאה בקבלת תשובה מהמודל" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "X-Daily-Remaining": String(DAILY_LIMIT - currentCount - 1),
      },
    });
  } catch (err) {
    console.error("halacha-chat error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
