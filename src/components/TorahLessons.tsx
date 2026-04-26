import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Youtube } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface ChannelConfig {
  key: string;
  rabbi: string;
  fallbackPlaylist: string; // playlist embed URL (uploads playlist) used until the latest video resolves
}

const CHANNELS: ChannelConfig[] = [
  {
    key: "meir-eliyahu",
    rabbi: "הרב מאיר אליהו",
    fallbackPlaylist:
      "https://www.youtube.com/embed/videoseries?list=UULlBotitx4zAGffm_Wdh7Bg&rel=0&modestbranding=1",
  },
  {
    key: "ben-porat-yosef",
    rabbi: "הרב יוסף בן פורת",
    fallbackPlaylist:
      "https://www.youtube.com/embed/videoseries?list=UUeNNZ1262dVNZgErdDk4RUg&rel=0&modestbranding=1",
  },
  {
    key: "yosef-mizrachi",
    rabbi: "הרב יוסף מזרחי",
    fallbackPlaylist:
      "https://www.youtube.com/embed/videoseries?list=UUY_RXl0nXVp4w3VpEwsNhUg&rel=0&modestbranding=1",
  },
];

interface LatestVideo {
  videoId: string;
  title: string;
}

interface LessonState {
  video: LatestVideo | null;
  loading: boolean;
}

const LessonCard = ({ channel }: { channel: ChannelConfig }) => {
  const [state, setState] = useState<LessonState>({ video: null, loading: true });

  useEffect(() => {
    let cancelled = false;
    const MAX_ATTEMPTS = 3;

    const load = async (attempt = 1): Promise<void> => {
      try {
        const { data, error } = await supabase.functions.invoke<LatestVideo>(
          `latest-torah-lesson?channel=${channel.key}`,
          { method: "GET" },
        );
        if (cancelled) return;
        if (error) throw error;
        setState({ video: data?.videoId ? data : null, loading: false });
      } catch (e) {
        if (cancelled) return;
        // Transient edge-runtime 503s — retry a few times with backoff,
        // then silently fall back to the channel's playlist embed.
        if (attempt < MAX_ATTEMPTS) {
          await new Promise((r) => setTimeout(r, 600 * attempt));
          if (!cancelled) return load(attempt + 1);
          return;
        }
        console.warn(
          `Falling back to playlist for ${channel.key} after ${attempt} attempts`,
        );
        setState({ video: null, loading: false });
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [channel.key]);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const embedParams = `rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&fs=1${
    origin ? `&origin=${encodeURIComponent(origin)}` : ""
  }`;
  const embedUrl = state.video
    ? `https://www.youtube-nocookie.com/embed/${state.video.videoId}?${embedParams}`
    : channel.fallbackPlaylist.replace(
        "https://www.youtube.com/embed/",
        "https://www.youtube-nocookie.com/embed/",
      ) + (channel.fallbackPlaylist.includes("?") ? "&playsinline=1&iv_load_policy=3" : "?playsinline=1&iv_load_policy=3");

  const title = state.loading
    ? "טוען שיעור…"
    : state.video?.title ?? `שיעור מאת ${channel.rabbi}`;

  return (
    <Card className="p-6 sm:p-8 border-gold/30 bg-gradient-parchment shadow-elegant">
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gradient-gold shadow-divine mb-3">
          <Youtube className="w-7 h-7 text-navy-deep" />
        </div>
        <p className="text-sm font-medium text-muted-foreground mb-1">
          {channel.rabbi}
        </p>
        <h3 className="text-xl sm:text-2xl md:text-3xl font-heading font-bold text-gradient-gold leading-tight">
          {title}
        </h3>
      </div>

      <div
        className="relative w-full overflow-hidden rounded-xl border border-gold/30 shadow-gold-lg bg-navy-deep/40"
        style={{ paddingTop: "56.25%" }}
      >
        <iframe
          src={embedUrl}
          title={`${channel.rabbi} - ${state.video?.title ?? "שיעור תורה"}`}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 w-full h-full"
        />
      </div>
    </Card>
  );
};

const TorahLessons = () => {
  return (
    <section id="torah-lessons" className="py-12 px-4 bg-background">
      <div className="container max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-heading font-bold text-gradient-gold leading-tight">
            רגע אחד של תורה – משנה את כל היום
          </h2>
          <p className="text-sm text-muted-foreground mt-2">
            עצור הכל, פתח את הלב והקדש כמה דקות לשיעור – הזכות שלך מתחילה כאן
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CHANNELS.map((channel) => (
            <LessonCard key={channel.key} channel={channel} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default TorahLessons;
