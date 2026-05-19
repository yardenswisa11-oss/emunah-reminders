import { Crown } from "lucide-react";
import bannerImg from "@/assets/kisui-rosh-banner.jpg";

const KisuiRoshBanner = ({ showImage = true }: { showImage?: boolean }) => {
  return (
    <section className="container max-w-5xl mx-auto px-4 my-8">
      <div className="relative overflow-hidden rounded-2xl shadow-elegant border border-gold/30 bg-navy-deep">
        <div className={showImage ? "grid md:grid-cols-2 gap-0" : "grid grid-cols-1"}>
          {showImage && (
          <div className="relative h-[260px] sm:h-[340px] md:h-auto md:min-h-[420px] overflow-hidden">
            <img
              src={bannerImg}
              alt="אישה מכוסת ראש בכיסוי זהב מהודר"
              loading="lazy"
              width={1920}
              height={1080}
              className="w-full h-full object-cover object-center"
            />
          </div>
          )}

          {/* Text side */}
          <div className="p-6 sm:p-10 text-right text-warm-white flex flex-col justify-center" dir="rtl">
            <div className="inline-flex w-fit items-center gap-2 mb-4 px-3 py-1 rounded-full bg-gold/20 border border-gold/40 backdrop-blur-sm">
              <Crown className="h-4 w-4 text-gold" />
              <span className="text-xs font-medium text-gold">מצוות כיסוי ראש</span>
            </div>

            <h2 className="text-2xl sm:text-3xl md:text-4xl font-heading font-bold mb-3 text-gradient-gold leading-tight">
              המטפחת שלך זה הכתר שלך
            </h2>

            <p className="text-base sm:text-lg text-white font-medium mb-2">
              את בת של מלך 👑
            </p>

            <p className="text-sm sm:text-base text-white mb-6 leading-relaxed">
              קחי על עצמך מצווה יקרה זו בשמחה ובאהבה.
              גלי קולקציית כיסויי ראש מהממים, מעוצבים בקפידה במיוחד עבורך.
            </p>

            <div className="inline-flex w-fit items-center gap-2 px-5 py-3 rounded-full bg-gradient-gold text-navy-deep font-semibold shadow-gold-lg">
              <Crown className="h-5 w-5" />
              <span>החנות תיפתח בקרוב...</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default KisuiRoshBanner;
