import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Youtube } from "lucide-react";

const YOUTUBE_CHANNEL =
  "https://www.youtube.com/channel/UCLlBotitx4zAGffm_Wdh7Bg";

const TorahLessons = () => {
  return (
    <section id="torah-lessons" className="py-12 px-4 bg-background">
      <div className="container max-w-2xl mx-auto">
        <Card className="p-8 border-gold/30 bg-gradient-parchment text-center shadow-elegant">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-gold shadow-divine mb-4">
            <Youtube className="w-8 h-8 text-navy-deep" />
          </div>
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-gradient-gold mb-3">
            שיעורי תורה
          </h2>
          <p className="text-muted-foreground mb-6 leading-relaxed">
            שיעוריו של הרב מאיר אליהו שליט"א בערוץ היוטיוב הרשמי
          </p>
          <Button
            asChild
            size="lg"
            className="bg-gradient-gold text-navy-deep font-bold shadow-gold-lg hover:scale-105 transition-transform"
          >
            <a
              href={YOUTUBE_CHANNEL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Youtube className="w-5 h-5 ml-2" />
              לצפייה בשיעורים ביוטיוב
            </a>
          </Button>
        </Card>
      </div>
    </section>
  );
};

export default TorahLessons;
