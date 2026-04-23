import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Youtube, Globe, PlayCircle, BookOpen } from "lucide-react";

const YOUTUBE_CHANNEL =
  "https://www.youtube.com/channel/UCLlBotitx4zAGffm_Wdh7Bg";
const OFFICIAL_SITE = "https://levmeirisrael.com/";
const LATEST_LESSONS = "https://levmeirisrael.com/last-lessons/";
const PARASHA_LESSONS = "https://levmeirisrael.com/parashat-shavua/";

const links = [
  {
    title: "ערוץ היוטיוב הרשמי",
    description: "כל השיעורים של הרב לצפייה ישירה",
    href: YOUTUBE_CHANNEL,
    icon: Youtube,
    accent: "text-[#FF0000]",
  },
  {
    title: "השיעורים האחרונים",
    description: "השיעורים החדשים ביותר באתר 'לב מאיר ישראל'",
    href: LATEST_LESSONS,
    icon: PlayCircle,
    accent: "text-gold",
  },
  {
    title: "פרשת השבוע",
    description: "שיעורי הרב על פרשת השבוע",
    href: PARASHA_LESSONS,
    icon: BookOpen,
    accent: "text-gold-light",
  },
  {
    title: "האתר הרשמי",
    description: "ספרים, שיעורים ועדכונים",
    href: OFFICIAL_SITE,
    icon: Globe,
    accent: "text-royal-purple-light",
  },
];

const TorahLessons = () => {
  return (
    <section id="torah-lessons" className="py-12 px-4 bg-background">
      <div className="container max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gradient-gold shadow-divine mb-3">
            <Youtube className="w-7 h-7 text-navy-deep" />
          </div>
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-gradient-gold mb-2">
            שיעורי תורה — הרב מאיר אליהו שליט"א
          </h2>
          <p className="text-muted-foreground">
            לזכות ולהתחזק משיעוריו של הרב — צפייה ישירה ביוטיוב ובאתר הרשמי
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {links.map(({ title, description, href, icon: Icon, accent }) => (
            <a
              key={href}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="group"
            >
              <Card className="h-full p-5 border-gold/30 bg-gradient-parchment hover:border-gold hover:shadow-gold transition-all duration-300 hover:-translate-y-1">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-12 h-12 rounded-full bg-navy-deep/5 border border-gold/30 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Icon className={`w-6 h-6 ${accent}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-heading font-semibold text-foreground text-lg mb-1">
                      {title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {description}
                    </p>
                  </div>
                </div>
              </Card>
            </a>
          ))}
        </div>

        <div className="flex justify-center mt-6">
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
              לצפייה בערוץ היוטיוב של הרב
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default TorahLessons;
