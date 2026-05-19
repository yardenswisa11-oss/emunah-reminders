import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Play, Youtube, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import FollowRabbiPanel from "@/components/FollowRabbiPanel";


interface ChannelConfig {
  key: string;
  rabbi: string;
  fallbackPlaylist: string; // playlist embed URL (uploads playlist) used until the latest video resolves
  highlight?: boolean; // mark as "newest lesson"
}

const CHANNELS: ChannelConfig[] = [
  {
    key: "ronen-haziza",
    rabbi: "הרב רונן חזיזה",
    fallbackPlaylist:
      "https://www.youtube.com/embed/videoseries?list=UUTeF9xIOw1Ulf-z-bzNmllw&rel=0&modestbranding=1",
    highlight: true,
  },
  {
    key: "yigal-cohen",
    rabbi: "הרב יגאל כהן",
    fallbackPlaylist:
      "https://www.youtube.com/embed/videoseries?list=UUJj9rLYpGAVZm8ZJHB46Tmw&rel=0&modestbranding=1",
    highlight: true,
  },
  {
    key: "zamir-cohen",
    rabbi: "הרב זמיר כהן",
    fallbackPlaylist:
      "https://www.youtube.com/embed/videoseries?list=UUQDDeGFnMl4Wj7QogO_5Gvg&rel=0&modestbranding=1",
    highlight: true,
  },
  {
    key: "meir-eliyahu",
    rabbi: "הרב מאיר אליהו",
    fallbackPlaylist:
      "https://www.youtube.com/embed/videoseries?list=UULlBotitx4zAGffm_Wdh7Bg&rel=0&modestbranding=1",
    highlight: true,
  },
  {
    key: "ben-porat-yosef",
    rabbi: "הרב יוסף בן פורת",
    fallbackPlaylist:
      "https://www.youtube.com/embed/videoseries?list=UUeNNZ1262dVNZgErdDk4RUg&rel=0&modestbranding=1",
    highlight: true,
  },
  {
    key: "yosef-mizrachi",
    rabbi: "הרב יוסף מזרחי",
    fallbackPlaylist:
      "https://www.youtube.com/embed/videoseries?list=UUY_RXl0nXVp4w3VpEwsNhUg&rel=0&modestbranding=1",
    highlight: true,
  },
];

interface LatestVideo {
  videoId?: string;
  title?: string;
  fallback?: boolean;
  error?: string;
}

interface LessonState {
  video: LatestVideo | null;
  loading: boolean;
}

const LessonCard = ({ channel }: { channel: ChannelConfig }) => {
  const [state, setState] = useState<LessonState>({ video: null, loading: true });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const MAX_ATTEMPTS = 3;

    const load = async (attempt = 1): Promise<void> => {
      try {
        const { data, error } = await supabase.functions.invoke<LatestVideo>(
          "latest-torah-lesson",
          { method: "POST", body: { channel: channel.key } },
        );
        if (cancelled) return;
        if (error) throw error;
        // Server signaled to fall back to the playlist embed.
        if (!data?.videoId || data?.fallback) {
          setState({ video: null, loading: false });
          return;
        }
        setState({
          video: { videoId: data.videoId, title: data.title ?? "" },
          loading: false,
        });
      } catch (e) {
        if (cancelled) return;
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
  const fallbackEmbedUrl = channel.fallbackPlaylist.replace(
    "https://www.youtube.com/embed/",
    "https://www.youtube-nocookie.com/embed/",
  );
  const fallbackJoiner = fallbackEmbedUrl.includes("?") ? "&" : "?";
  const embedUrl = state.video?.videoId
    ? `https://www.youtube-nocookie.com/embed/${state.video.videoId}?${embedParams}`
    : `${fallbackEmbedUrl}${fallbackJoiner}${embedParams}`;

  const title = state.loading
    ? "טוען שיעור…"
    : state.video?.title ?? `שיעור מאת ${channel.rabbi}`;
  const thumbnailUrl = state.video?.videoId
    ? `https://i.ytimg.com/vi/${state.video.videoId}/hqdefault.jpg`
    : null;

  return (
    <Card
      className={`relative p-3 sm:p-6 md:p-8 bg-gradient-parchment shadow-elegant ${
        channel.highlight
          ? "border-2 border-gold shadow-gold-lg ring-1 ring-gold/40"
          : "border-gold/30"
      }`}
    >
      {channel.highlight && (
        <div className="absolute -top-2 right-2 sm:right-4 z-10">
          <span className="inline-flex items-center gap-1 bg-gradient-gold text-navy-deep text-[9px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full shadow-gold whitespace-nowrap">
            <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
            השיעור האחרון
          </span>
        </div>
      )}
      <div className="text-center mb-3 sm:mb-6">
        <div className="inline-flex items-center justify-center w-9 h-9 sm:w-14 sm:h-14 rounded-full bg-gradient-gold shadow-divine mb-2 sm:mb-3">
          <Youtube className="w-5 h-5 sm:w-7 sm:h-7 text-navy-deep" />
        </div>
        <p className="text-sm sm:text-base font-bold text-foreground mb-1 leading-tight">
          {channel.rabbi}
        </p>
        <p className="text-[9px] sm:text-[10px] uppercase tracking-wider text-gold/80 font-semibold mb-1">
          נושא השיעור
        </p>
        <h3 className="text-[12px] sm:text-base md:text-lg font-heading font-bold text-foreground leading-tight line-clamp-3 min-h-[2.5rem]">
          {title}
        </h3>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button
            type="button"
            className="sm:hidden relative w-full overflow-hidden rounded-lg border border-gold/30 shadow-gold-lg bg-navy-deep/40 aspect-video"
            aria-label={`פתח שיעור מאת ${channel.rabbi}`}
          >
            {thumbnailUrl ? (
              <img
                src={thumbnailUrl}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : null}
            <span className="absolute inset-0 bg-navy-deep/30" />
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-gold shadow-divine">
                <Play className="h-5 w-5 fill-current text-navy-deep" />
              </span>
            </span>
          </button>
        </DialogTrigger>
        <DialogContent className="max-w-[94vw] p-2 border-gold/30 bg-background">
          <DialogTitle className="sr-only">{title}</DialogTitle>
          <div className="relative w-full overflow-hidden rounded-lg bg-navy-deep/40 aspect-video">
            <iframe
              src={open ? embedUrl : "about:blank"}
              title={`${channel.rabbi} - ${state.video?.title ?? "שיעור תורה"}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="absolute inset-0 w-full h-full"
            />
          </div>
        </DialogContent>
      </Dialog>

      <div className="hidden sm:block relative w-full overflow-hidden rounded-xl border border-gold/30 shadow-gold-lg bg-navy-deep/40 aspect-video">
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
      <p className="text-[9px] sm:text-[10px] text-muted-foreground/80 text-center mt-2 leading-tight">
        מתוך ערוץ היוטיוב הרשמי של {channel.rabbi} · כל הזכויות שמורות לבעלי הערוץ
      </p>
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

        <FollowRabbiPanel
          rabbis={CHANNELS.map((c) => ({ key: c.key, label: c.rabbi }))}
        />



        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {CHANNELS.map((channel) => (
            <LessonCard key={channel.key} channel={channel} />
          ))}
        </div>

        <p className="text-center text-[11px] sm:text-xs text-muted-foreground mt-8 max-w-3xl mx-auto leading-relaxed">
          📺 כל השיעורים משובצים ישירות מערוצי היוטיוב הרשמיים של הרבנים. כל הזכויות שמורות
          לבעלי הערוצים והיוצרים. האפליקציה אינה מאחסנת את התוכן ואינה טוענת לבעלות עליו —
          אנו מודים לרבנים על הפצת התורה בפלטפורמה הציבורית.
        </p>
      </div>
    </section>
  );
};

export default TorahLessons;
