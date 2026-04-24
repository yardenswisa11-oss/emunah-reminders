import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Youtube } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const FALLBACK_PLAYLIST_EMBED =
  "https://www.youtube.com/embed/videoseries?list=UULlBotitx4zAGffm_Wdh7Bg&rel=0&modestbranding=1";

interface LatestVideo {
  videoId: string;
  title: string;
}

const TorahLessons = () => {
  const [video, setVideo] = useState<LatestVideo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase.functions.invoke<LatestVideo>(
          "latest-torah-lesson",
          { method: "GET" },
        );
        if (cancelled) return;
        if (error) throw error;
        if (data?.videoId) setVideo(data);
      } catch (e) {
        console.error("Failed to load latest torah lesson:", e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const embedUrl = video
    ? `https://www.youtube.com/embed/${video.videoId}?rel=0&modestbranding=1`
    : FALLBACK_PLAYLIST_EMBED;

  return (
    <section id="torah-lessons" className="py-12 px-4 bg-background">
      <div className="container max-w-3xl mx-auto">
        <Card className="p-6 sm:p-8 border-gold/30 bg-gradient-parchment shadow-elegant">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gradient-gold shadow-divine mb-3">
              <Youtube className="w-7 h-7 text-navy-deep" />
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-heading font-bold text-gradient-gold leading-tight">
              {loading ? "טוען שיעור…" : video?.title ?? "שיעור הרב מאיר אליהו"}
            </h2>
          </div>

          <div
            className="relative w-full overflow-hidden rounded-xl border border-gold/30 shadow-gold-lg bg-navy-deep/40"
            style={{ paddingTop: "56.25%" }}
          >
            <iframe
              src={embedUrl}
              title={video?.title ?? "שיעור הרב מאיר אליהו"}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="absolute inset-0 w-full h-full"
            />
          </div>
        </Card>
      </div>
    </section>
  );
};

export default TorahLessons;
