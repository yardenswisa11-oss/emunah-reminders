import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Crown, ArrowLeft } from "lucide-react";
import bannerImg from "@/assets/kisui-rosh-banner.jpg";

const KisuiRoshBanner = () => {
  return (
    <section className="container max-w-5xl mx-auto px-4 my-8">
      <div className="relative overflow-hidden rounded-2xl shadow-elegant border border-gold/30 group">
        <img
          src={bannerImg}
          alt="אישה מכוסת ראש בכיסוי זהב מהודר"
          loading="lazy"
          width={1920}
          height={1080}
          className="w-full h-[320px] sm:h-[420px] md:h-[480px] object-cover object-center transition-transform duration-700 group-hover:scale-105"
        />
        {/* Dark overlay for text readability (RTL: gradient from right) */}
        <div className="absolute inset-0 bg-gradient-to-l from-navy-deep/95 via-navy-deep/70 to-navy-deep/10" />

        <div className="absolute inset-0 flex items-center">
          <div className="w-full md:w-3/5 p-6 sm:p-10 text-right text-warm-white" dir="rtl">
            <div className="inline-flex items-center gap-2 mb-4 px-3 py-1 rounded-full bg-gold/20 border border-gold/40 backdrop-blur-sm">
              <Crown className="h-4 w-4 text-gold" />
              <span className="text-xs font-medium text-gold">מצוות כיסוי ראש</span>
            </div>

            <h2 className="text-2xl sm:text-3xl md:text-4xl font-heading font-bold mb-3 text-gradient-gold leading-tight">
              המטפחת שלך זה הכתר שלך
            </h2>

            <p className="text-base sm:text-lg text-warm-white font-medium mb-2">
              את בת של מלך 👑
            </p>

            <p className="text-sm sm:text-base text-warm-white/90 mb-6 max-w-md leading-relaxed">
              קחי על עצמך מצווה יקרה זו בשמחה ובאהבה.
              גלי קולקציית כיסויי ראש מהממים, מעוצבים בקפידה במיוחד עבורך.
            </p>

            <Link to="/shop">
              <Button
                size="lg"
                className="bg-gradient-gold text-navy-deep hover:opacity-90 font-semibold shadow-gold-lg group/btn"
              >
                לכניסה לחנות
                <ArrowLeft className="h-5 w-5 mr-2 group-hover/btn:-translate-x-1 transition-transform" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default KisuiRoshBanner;
