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

async function fetchHtml(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Accept-Language": "he,en;q=0.9",
    },
  });
  if (!res.ok) {
    throw new Error(`YouTube page returned ${res.status}`);
  }
  return await res.text();
}

function parseLatestFromHtml(html: string): LatestVideo | null {
  // Strategy 1: full videoRenderer with title.runs
  const rendererRunsRegex =
    /"videoRenderer":\{"videoId":"([A-Za-z0-9_-]{11})"[^]*?"title":\{"runs":\[\{"text":"([^"]+)"/;
  const m1 = html.match(rendererRunsRegex);
  if (m1) return { videoId: m1[1], title: decodeJsonString(m1[2]) };

  // Strategy 2: videoRenderer with simpleText title
  const rendererSimpleRegex =
    /"videoRenderer":\{"videoId":"([A-Za-z0-9_-]{11})"[^]*?"title":\{"simpleText":"([^"]+)"/;
  const m2 = html.match(rendererSimpleRegex);
  if (m2) return { videoId: m2[1], title: decodeJsonString(m2[2]) };

  // Strategy 3: gridVideoRenderer (used on some channel layouts)
  const gridRegex =
    /"gridVideoRenderer":\{"videoId":"([A-Za-z0-9_-]{11})"[^]*?"title":\{(?:"runs":\[\{"text":"([^"]+)"|"simpleText":"([^"]+)")/;
  const m3 = html.match(gridRegex);
  if (m3) return { videoId: m3[1], title: decodeJsonString(m3[2] ?? m3[3] ?? "") };

  // Strategy 4: pair first videoId with first accessible title-like field nearby
  const idMatch = html.match(/"videoId":"([A-Za-z0-9_-]{11})"/);
  if (idMatch) {
    const titleMatch =
      html.match(/"title":\{"runs":\[\{"text":"([^"]+)"/) ??
      html.match(/"title":\{"simpleText":"([^"]+)"/) ??
      html.match(/"accessibility":\{"accessibilityData":\{"label":"([^"]+)"/);
    return {
      videoId: idMatch[1],
      title: titleMatch ? decodeJsonString(titleMatch[1]) : "השיעור האחרון",
    };
  }
  return null;
}

async function fetchLatestVideo(channelId: string): Promise<LatestVideo> {
  // Try /videos first, then /streams, then channel home as fallback.
  const candidates = [
    `https://www.youtube.com/channel/${channelId}/videos`,
    `https://www.youtube.com/channel/${channelId}`,
    `https://www.youtube.com/channel/${channelId}/streams`,
  ];

  let lastError: unknown = null;
  for (const url of candidates) {
    try {
      const html = await fetchHtml(url);
      const parsed = parseLatestFromHtml(html);
      if (parsed) return parsed;
    } catch (e) {
      lastError = e;
    }
  }
  throw new Error(
    `Could not parse latest video from YouTube page${
      lastError instanceof Error ? `: ${lastError.message}` : ""
    }`,
  );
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
