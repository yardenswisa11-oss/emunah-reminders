import { Link } from "@/lib/router-compat";
import { Flame, ArrowLeft } from "lucide-react";

// Permanent sale promo — highlighted, standalone (not next to launch promo).
// Placed deeper in the shop page so it lives in its own visual space.
export const SaleBanner = () => {
  return (
    <section dir="rtl" className="relative overflow-hidden py-6 md:py-8 bg-black">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(212,175,55,0.15),_transparent_70%)]" />
      <div className="relative max-w-5xl mx-auto px-4">
        <div className="relative rounded-2xl border-2 border-gold bg-gradient-to-l from-[#1a1208] via-black to-[#1a1208] p-5 md:p-7 shadow-gold-lg overflow-hidden">
          {/* corner flare */}
          <div className="pointer-events-none absolute -top-10 -left-10 h-40 w-40 rounded-full bg-gold/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 -right-10 h-40 w-40 rounded-full bg-gold/20 blur-3xl" />

          <div className="relative flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-right">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center h-14 w-14 rounded-full bg-gradient-gold shadow-gold shrink-0">
                <Flame className="h-7 w-7 text-black" />
              </div>
              <div>
                <span className="inline-block rounded-full bg-gradient-gold px-3 py-0.5 text-[10px] md:text-xs font-shop font-extrabold text-black tracking-widest uppercase mb-2">
                  מבצע קבוע · סייל
                </span>
                <p className="font-shop text-xl md:text-3xl font-extrabold text-warm-white leading-tight">
                  <span className="text-gold">3 מטפחות</span> ב-
                  <span className="text-3xl md:text-5xl text-gold mx-1">₪100</span>
                </p>
                <p className="text-xs md:text-sm text-warm-white/75 mt-1">כל מטפחות הסייל · מלאי מוגבל</p>
              </div>
            </div>

            <Link
              to="/shop?cat=sale"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-gold px-6 py-3 text-sm md:text-base font-shop font-bold text-black shadow-gold hover:shadow-gold-lg transition-all whitespace-nowrap"
            >
              לצפייה במטפחות הסייל
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SaleBanner;
