// Check each user's subscribed rabbi for a new YouTube lesson and push notify.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const CHANNELS: Record<string, { id: string; label: string }> = {
  "ronen-haziza": { id: "UCTeF9xIOw1Ulf-z-bzNmllw", label: "הרב רונן חזיזה" },
  "yigal-cohen": { id: "UCJj9rLYpGAVZm8ZJHB46Tmw", label: "הרב יגאל כהן" },
  "zamir-cohen": { id: "UCQDDeGFnMl4Wj7QogO_5Gvg", label: "הרב זמיר כהן" },
  "meir-eliyahu": { id: "UCLlBotitx4zAGffm_Wdh7Bg", label: "הרב מאיר אליהו" },
  "ben-porat-yosef": { id: "UCeNNZ1262dVNZgErdDk4RUg", label: "הרב יוסף בן פורת" },
  "yosef-mizrachi": { id: "UCY_RXl0nXVp4w3VpEwsNhUg", label: "הרב יוסף מזרחי" },
};

function decodeXmlEntities(s: string): string {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&");
}

async function fetchLatestVideo(
  channelId: string
): Promise<{ videoId: string; title: string } | null> {
  try {
    const res = await fetch(
      `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
          "Accept-Language": "he,en;q=0.9",
        },
      }
    );
    if (!res.ok) return null;
    const xml = await res.text();
    const entry = xml.match(/<entry>[\s\S]*?<\/entry>/);
    if (!entry) return null;
    const videoIdMatch = entry[0].match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
    const titleMatch = entry[0].match(/<title>([^<]+)<\/title>/);
    if (!videoIdMatch) return null;
    return {
      videoId: videoIdMatch[1],
      title: titleMatch ? decodeXmlEntities(titleMatch[1]) : "שיעור חדש",
    };
  } catch (e) {
    console.error("fetchLatestVideo error", channelId, e);
    return null;
  }
}

Deno.serve(async (req) => {
  // FROZEN: reminders app paused — shop only. Remove this line to re-enable.
  if (true) return new Response(JSON.stringify({ ok: true, frozen: true }), { headers: { "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const VAPID_PUBLIC_KEY =
      "BGTNKMmLweNFH4dUH6lRx6LwzuiORNtPPTLwjknp6rvX9j54o-6bdXtFR1L2W5kWYnwhnenb7rCaT0C8V9csn1E";
    const VAPID_PRIVATE_KEY = Deno.env.get("VAPID_PRIVATE_KEY") || "";
    const rawSubject = Deno.env.get("VAPID_SUBJECT") || "";
    const VAPID_SUBJECT = /^(mailto:|https?:\/\/)/.test(rawSubject)
      ? rawSubject
      : "mailto:Tslil157@gmail.com";

    if (!VAPID_PRIVATE_KEY) {
      return new Response(JSON.stringify({ error: "VAPID_PRIVATE_KEY missing" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Load all subscriptions
    const { data: subs, error: subsErr } = await supabase
      .from("rabbi_subscriptions")
      .select("id, user_id, channel_key, last_video_id");
    if (subsErr) throw subsErr;
    if (!subs || subs.length === 0) {
      return new Response(JSON.stringify({ ok: true, message: "no subs" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch latest video per unique channel (cache per request)
    const uniqueChannels = Array.from(new Set(subs.map((s) => s.channel_key)));
    const latestByChannel = new Map<
      string,
      { videoId: string; title: string } | null
    >();
    for (const key of uniqueChannels) {
      const channel = CHANNELS[key];
      if (!channel) {
        latestByChannel.set(key, null);
        continue;
      }
      latestByChannel.set(key, await fetchLatestVideo(channel.id));
    }

    let sent = 0;
    let failed = 0;
    const invalidEndpoints: string[] = [];
    const nowIso = new Date().toISOString();

    for (const sub of subs) {
      const latest = latestByChannel.get(sub.channel_key);
      if (!latest) continue;

      const isFirstTime = !sub.last_video_id;

      if (!isFirstTime && latest.videoId === sub.last_video_id) {
        await supabase
          .from("rabbi_subscriptions")
          .update({ last_checked_at: nowIso })
          .eq("id", sub.id);
        continue;
      }

      // New video! Send push and update baseline.
      const { data: pushSubs } = await supabase
        .from("push_subscriptions")
        .select("endpoint, p256dh, auth")
        .eq("user_id", sub.user_id);

      const channelLabel =
        CHANNELS[sub.channel_key]?.label || "הרב שבחרת";
      const payload = JSON.stringify({
        title: `📺 שיעור חדש מאת ${channelLabel}`,
        body: latest.title,
        tag: `torah-lesson-${latest.videoId}`,
        url: `/app#torah-lessons`,
      });
      // Always create in-app notification (bell)
      await supabase.from("in_app_notifications").insert({
        user_id: sub.user_id,
        title: `📺 שיעור חדש מאת ${channelLabel}`,
        body: latest.title,
        url: "/app#torah-lessons",
      });


      for (const s of pushSubs || []) {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            payload
          );
          sent++;
        } catch (e: any) {
          failed++;
          const code = e?.statusCode;
          if (code === 404 || code === 410) invalidEndpoints.push(s.endpoint);
          console.error("push failed", code, e?.body || e?.message);
        }
      }

      await supabase
        .from("rabbi_subscriptions")
        .update({ last_video_id: latest.videoId, last_checked_at: nowIso })
        .eq("id", sub.id);
    }

    if (invalidEndpoints.length > 0) {
      await supabase
        .from("push_subscriptions")
        .delete()
        .in("endpoint", invalidEndpoints);
    }

    return new Response(
      JSON.stringify({ ok: true, checked: subs.length, sent, failed }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e: any) {
    console.error("check-new-torah-lessons error", e);
    return new Response(JSON.stringify({ error: e?.message || "error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
