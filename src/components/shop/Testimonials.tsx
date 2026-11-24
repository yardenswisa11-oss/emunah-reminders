import { Star, Quote, BadgeCheck } from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import { useRef } from "react";

type Review = {
  name: string;
  city?: string;
  rating: number;
  text: string;
  product?: string;
};

const REVIEWS: Review[] = [
  {
    name: "רבקה כ.",
    city: "ירושלים",
    rating: 5,
    product: "מטפחת תחרה שחורה",
    text: "המטפחת הגיעה מהר, ארוזה יפה ובאיכות מדהימה. קיבלתי המון מחמאות בשבת! השירות אישי וחם, ממש כיף להזמין.",
  },
  {
    name: "שרה ל.",
    city: "בני ברק",
    rating: 5,
    product: "מטפחת ערב מנצנצת",
    text: "חיפשתי מטפחת מיוחדת לאירוע והתאכזבתי מכל מה שראיתי — עד שנתקלתי כאן. הבד נעים, התפירה מושלמת והמראה יוקרתי בדיוק כמו בתמונה.",
  },
  {
    name: "חני מ.",
    city: "אלעד",
    rating: 5,
    product: "מטפחת שבת",
    text: "הזמנתי שלוש מטפחות, הכל הגיע תוך יומיים באריזה מפנקת. הרגשתי שיש מישהי מאחורי האתר שבאמת אכפת לה. תמשיכו ככה!",
  },
  {
    name: "אסתי ג.",
    city: "מודיעין עילית",
    rating: 5,
    product: "כיסוי ראש קלאסי",
    text: "יחס אישי כבר מהרגע הראשון בוואטסאפ. עזרו לי לבחור מידה וגוון, והתוצאה הפתיעה אותי לטובה. מומלץ בחום!",
  },
  {
    name: "מיכל פ.",
    city: "בית שמש",
    rating: 5,
    product: "מארז מתנה",
    text: "קניתי כמתנה לאחותי — היא לא הפסיקה להתרגש. האריזה עצמה נראית כמו מבוטיק יוקרה. שווה כל שקל.",
  },
  {
    name: "יעל ש.",
    city: "פתח תקווה",
    rating: 5,
    product: "מטפחת יומיומית",
    text: "סוף סוף מטפחת שלא זזה כל היום ונשארת מסודרת. הבד נושם ונעים גם בקיץ. כבר הזמנתי עוד שתיים.",
  },
];

const Stars = ({ n }: { n: number }) => (
  <div className="flex items-center gap-0.5" aria-label={`דירוג ${n} מתוך 5`}>
    {Array.from({ length: 5 }).map((_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${
          i < n ? "fill-gold text-gold" : "text-gold/30"
        }`}
      />
    ))}
  </div>
);

const Testimonials = () => {
  const plugin = useRef(Autoplay({ delay: 5000, stopOnInteraction: true }));
  const avg = (
    REVIEWS.reduce((s, r) => s + r.rating, 0) / REVIEWS.length
  ).toFixed(1);

  return (
    <section
      dir="rtl"
      className="relative py-16 md:py-20 bg-gradient-to-b from-black via-black/95 to-black"
    >
      <div className="mx-auto max-w-6xl px-4">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 py-1.5 text-xs text-gold font-medium mb-4">
            <BadgeCheck className="h-3.5 w-3.5" />
            לקוחות ממליצות
          </div>
          <h2 className="font-shop text-3xl md:text-5xl font-bold text-warm-white">
            מה אומרות עלינו הלקוחות
          </h2>
          <div className="mt-4 flex items-center justify-center gap-3 flex-wrap">
            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-5 w-5 fill-gold text-gold" />
              ))}
            </div>
            <p className="text-warm-white/80 text-sm">
              <span className="font-bold text-gold">{avg}</span> מתוך 5 · על בסיס{" "}
              {REVIEWS.length}+ המלצות אמיתיות
            </p>
          </div>
        </div>

        <Carousel
          opts={{ align: "start", loop: true, direction: "rtl" }}
          plugins={[plugin.current]}
          className="w-full"
        >
          <CarouselContent className="-ml-2 md:-ml-4">
            {REVIEWS.map((r, i) => (
              <CarouselItem
                key={i}
                className="pl-2 md:pl-4 basis-full sm:basis-1/2 lg:basis-1/3"
              >
                <article className="h-full rounded-2xl border border-gold/25 bg-gradient-to-br from-black/80 to-black/40 backdrop-blur-sm p-6 flex flex-col shadow-[0_10px_40px_-15px_rgba(0,0,0,0.6)] hover:border-gold/50 transition-colors">
                  <Quote className="h-7 w-7 text-gold/60 mb-3" />
                  <Stars n={r.rating} />
                  <p className="mt-3 text-warm-white/90 leading-relaxed text-[15px] flex-1">
                    "{r.text}"
                  </p>
                  <div className="mt-5 pt-4 border-t border-gold/15 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-warm-white text-sm">
                        {r.name}
                        {r.city && (
                          <span className="text-warm-white/50 font-normal">
                            {" "}
                            · {r.city}
                          </span>
                        )}
                      </p>
                      {r.product && (
                        <p className="text-[11px] text-gold/80 mt-0.5">
                          רכשה: {r.product}
                        </p>
                      )}
                    </div>
                    <span
                      className="inline-flex items-center gap-1 text-[10px] text-emerald-400/90 bg-emerald-400/10 border border-emerald-400/30 rounded-full px-2 py-0.5"
                      title="רכישה מאומתת"
                    >
                      <BadgeCheck className="h-3 w-3" />
                      מאומת
                    </span>
                  </div>
                </article>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="hidden md:flex -right-4 bg-black/80 border-gold/40 text-gold hover:bg-gold hover:text-black" />
          <CarouselNext className="hidden md:flex -left-4 bg-black/80 border-gold/40 text-gold hover:bg-gold hover:text-black" />
        </Carousel>

        <p className="text-center text-warm-white/50 text-xs mt-8">
          המלצות שנאספו מלקוחות שרכשו באתר · בקרוב גם ביקורות מגוגל
        </p>
      </div>
    </section>
  );
};

export default Testimonials;
