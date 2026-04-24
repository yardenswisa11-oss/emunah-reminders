import { Card } from "@/components/ui/card";
import { Youtube } from "lucide-react";

// Channel: הרב מאיר אליהו (UC...). The uploads playlist always replaces "UC" with "UU".
const CHANNEL_ID = "UCLlBotitx4zAGffm_Wdh7Bg";
const UPLOADS_PLAYLIST = `UU${CHANNEL_ID.slice(2)}`;
// Embedding the uploads playlist makes YouTube auto-load the latest video first.
const EMBED_URL = `https://www.youtube.com/embed/videoseries?list=${UPLOADS_PLAYLIST}&rel=0&modestbranding=1`;

const TorahLessons = () => {
  return (
    <section id="torah-lessons" className="py-12 px-4 bg-background">
      <div className="container max-w-3xl mx-auto">
        <Card className="p-6 sm:p-8 border-gold/30 bg-gradient-parchment shadow-elegant">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gradient-gold shadow-divine mb-3">
              <Youtube className="w-7 h-7 text-navy-deep" />
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-heading font-bold text-gradient-gold mb-2">
              שיעור התורה האחרון
            </h2>
            <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
              השיעור החדש ביותר של הרב מאיר אליהו שליט״א — מתעדכן אוטומטית
            </p>
          </div>

          <div className="relative w-full overflow-hidden rounded-xl border border-gold/30 shadow-gold-lg bg-navy-deep/40" style={{ paddingTop: "56.25%" }}>
            <iframe
              src={EMBED_URL}
              title="שיעור התורה האחרון של הרב מאיר אליהו"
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
