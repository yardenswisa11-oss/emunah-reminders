// Fetch the latest video from a YouTube channel by scraping the public /videos page.
// No API key required. Returns { videoId, title }.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Allow-list of supported channels. Keys are short slugs used by the client.
const CHANNELS: Record<string, { id: string; label: string }> = {
  "meir-eliyahu": { id: "UCLlBotitx4zAGffm_Wdh7Bg", label: "הרב מאיר אליהו" },
  "ben-porat-yosef": { id: "UCuJj_ZNCmDZ6otdPtw8g6sg", label: "אשרי האיש - הרב יוסף בן פורת" },
  "yosef-mizrachi": { id: "UCY_RXl0nXVp4w3VpEwsNhUg", label: "הרב יוסף מזרחי" },
};

interface LatestVideo {
  videoId: string;
  title: string;
}

const cache = new Map<string, { data: LatestVideo; expiresAt: number }>();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

async function fetchLatestVideo(channelId: string): Promise<LatestVideo> {
  const url = `https://www.youtube.com/channel/${channelId}/videos`;
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Accept-Language": "he,en;q=0.9",
    },
  });
  if (!res.ok) {
    throw new Error(`YouTube channel page returned ${res.status}`);
  }
  const html = await res.text();

  // Find the first videoRenderer with both videoId and a title.
  const rendererRegex =
    /"videoRenderer":\{"videoId":"([A-Za-z0-9_-]{11})"[^]*?"title":\{"runs":\[\{"text":"([^"]+)"/;
  const match = html.match(rendererRegex);

  if (!match) {
    // Fallback: separate look-ups (less precise but still latest video on /videos tab).
    const idMatch = html.match(/"videoId":"([A-Za-z0-9_-]{11})"/);
    const titleMatch = html.match(/"title":\{"runs":\[\{"text":"([^"]+)"/);
    if (!idMatch || !titleMatch) {
      throw new Error("Could not parse latest video from YouTube page");
    }
    return { videoId: idMatch[1], title: decodeJsonString(titleMatch[1]) };
  }

  return { videoId: match[1], title: decodeJsonString(match[2]) };
}

// Decode JSON-style escapes like \u05d0 or \" within the captured title.
function decodeJsonString(raw: string): string {
  try {
    return JSON.parse(`"${raw}"`);
  } catch {
    return raw;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const channelKey = url.searchParams.get("channel") ?? "meir-eliyahu";
    const channel = CHANNELS[channelKey];
    if (!channel) {
      return new Response(
        JSON.stringify({ error: `Unknown channel: ${channelKey}` }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        },
      );
    }

    const now = Date.now();
    const cached = cache.get(channelKey);
    if (!cached || cached.expiresAt < now) {
      const data = await fetchLatestVideo(channel.id);
      cache.set(channelKey, { data, expiresAt: now + CACHE_TTL_MS });
    }

    return new Response(JSON.stringify(cache.get(channelKey)!.data), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=300",
      },
      status: 200,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("latest-torah-lesson error:", message);
    return new Response(JSON.stringify({ error: message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
