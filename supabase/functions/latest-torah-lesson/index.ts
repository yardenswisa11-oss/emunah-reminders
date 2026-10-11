// Fetch the latest video from a YouTube channel via the public RSS feed.
// No API key required. Returns { videoId, title }.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Allow-list of supported channels. Keys are short slugs used by the client.
const CHANNELS: Record<string, { id: string; label: string }> = {
  "ronen-haziza": { id: "UCTeF9xIOw1Ulf-z-bzNmllw", label: "הרב רונן חזיזה" },
  "yigal-cohen": { id: "UCJj9rLYpGAVZm8ZJHB46Tmw", label: "הרב יגאל כהן" },
  "zamir-cohen": { id: "UCQDDeGFnMl4Wj7QogO_5Gvg", label: "הרב זמיר כהן" },
  "meir-eliyahu": { id: "UCLlBotitx4zAGffm_Wdh7Bg", label: "הרב מאיר אליהו" },
  "ben-porat-yosef": { id: "UCeNNZ1262dVNZgErdDk4RUg", label: "הרב יוסף בן פורת" },
  "yosef-mizrachi": { id: "UCY_RXl0nXVp4w3VpEwsNhUg", label: "הרב יוסף מזרחי" },
};

interface LatestVideo {
  videoId: string;
  title: string;
}

const cache = new Map<string, { data: LatestVideo; expiresAt: number }>();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

function decodeXmlEntities(s: string): string {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&");
}

class UpstreamError extends Error {
  status: number;
  constructor(status: number) {
    super(`YouTube RSS returned ${status}`);
    this.status = status;
  }
}

async function fetchLatestVideo(channelId: string): Promise<LatestVideo> {
  const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Accept-Language": "he,en;q=0.9",
    },
  });
  if (!res.ok) {
    // Drain body to avoid resource leak
    await res.text().catch(() => "");
    throw new UpstreamError(res.status);
  }
  const xml = await res.text();

  // Find the first <entry>…</entry> (entries are listed newest first).
  const entryMatch = xml.match(/<entry>([\s\S]*?)<\/entry>/);
  if (!entryMatch) {
    throw new Error("No videos found in YouTube feed");
  }
  const entry = entryMatch[1];
  const idMatch = entry.match(/<yt:videoId>([A-Za-z0-9_-]{11})<\/yt:videoId>/);
  const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/);
  if (!idMatch) {
    throw new Error("Could not parse videoId from feed");
  }
  return {
    videoId: idMatch[1],
    title: titleMatch ? decodeXmlEntities(titleMatch[1].trim()) : "השיעור האחרון",
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // FROZEN: coming soon — saves credits. Remove this line to re-enable.
  if (true) return new Response(JSON.stringify({ fallback: true, frozen: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

  try {
    const url = new URL(req.url);
    let channelKey = url.searchParams.get("channel");
    if (!channelKey && (req.method === "POST" || req.method === "PUT")) {
      try {
        const body = await req.json();
        if (body && typeof body.channel === "string") channelKey = body.channel;
      } catch {
        // ignore
      }
    }
    channelKey = channelKey ?? "meir-eliyahu";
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
    // Return 200 with a fallback flag so the client can gracefully use the
    // playlist embed instead of surfacing a runtime error.
    const status = error instanceof UpstreamError ? error.status : 0;
    return new Response(
      JSON.stringify({ error: message, fallback: true, upstreamStatus: status }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      },
    );
  }
});
