import { Card } from "@/components/ui/card";
import { Heart, Sparkles } from "lucide-react";

const PidyonTzedaka = () => {
  return (
    <section className="py-12 px-4 bg-background">
      <div className="container max-w-2xl mx-auto">
        <Card className="p-8 sm:p-10 text-center border-gold/30 bg-gradient-parchment shadow-elegant">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-gold shadow-divine mb-4">
            <Heart className="w-8 h-8 text-navy-deep" />
          </div>

          <h2 className="text-3xl md:text-4xl font-heading font-bold text-gradient-gold mb-3">
            פדיון צדקה
          </h2>

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gold/10 border border-gold/30 mb-4">
            <Sparkles className="w-4 h-4 text-gold" />
            <span className="text-sm font-semibold text-gold">בקרוב…</span>
          </div>

          <p className="text-muted-foreground leading-relaxed max-w-md mx-auto">
            אנחנו עובדים על אפשרות נוחה ובטוחה להעברת פדיון צדקה יחד עם בקשה
            לתפילה. תכונה זו תהיה זמינה בקרוב — תודה על הסבלנות 🙏
          </p>
        </Card>
      </div>
    </section>
  );
};

export default PidyonTzedaka;
