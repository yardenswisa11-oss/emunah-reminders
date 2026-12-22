import { useEffect, useState } from "react";
import { Link } from "@/lib/router-compat";
import { ArrowLeft } from "lucide-react";
import logoShop from "@/assets/logo-shop.png";
import DailyScarvesBanner, { DAILY_SCARVES_WHATSAPP_URL } from "@/components/shop/DailyScarvesBanner";
import dailyScarvesModel from "@/assets/daily-scarves-model-small.jpg.asset.json";

/** Stand-alone promo page for the everyday scarves (WhatsApp sales) — shareable at /daily. */
const DailyScarves = () => {
  // The sticky phone button appears only while the banner's own WhatsApp button is off screen,
  // so the shopper never sees the same green button twice.
  const [showSticky, setShowSticky] = useState(false);
  useEffect(() => {
    const cta = document.querySelector("[data-daily-whatsapp-cta]");
    if (!cta) return;
    const observer = new IntersectionObserver(([entry]) => setShowSticky(!entry?.isIntersecting));
    observer.observe(cta);
    return () => observer.disconnect();
  }, []);

  return (
  <div dir="rtl" className="min-h-[100dvh] bg-black text-warm-white flex flex-col">

    <header className="pt-5 pb-4 flex flex-col items-center gap-1.5">
      <Link to="/shop" aria-label="לחנות באמונה שלמה">
        <img src={logoShop} alt="באמונה שלמה" className="h-14 md:h-20 w-auto" />
      </Link>
      <p className="font-shop-body text-sm md:text-base tracking-wide text-warm-white">מטפחות מעוצבות</p>
    </header>

    <main className="flex-1 container max-w-5xl mx-auto px-4 pb-24 md:pb-10">
      <DailyScarvesBanner className="mb-8" headingLevel="h1" />

      <div className="scroll-mb-20 flex flex-col items-center gap-3 text-center">
        <p className="font-shop-body text-sm md:text-base text-warm-white/70">
          רוצה לראות גם את המטפחות המעוצבות שלנו?
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 rounded-full border border-gold/50 px-6 py-2.5 font-shop font-bold text-gold transition-colors hover:bg-gold/10"
        >
          לכל החנות
          <ArrowLeft className="h-4 w-4" />
        </Link>
      </div>
    </main>

    {/* sticky WhatsApp button on mobile */}
    {showSticky && (
    <a
      href={DAILY_SCARVES_WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="md:hidden fixed inset-x-4 bottom-4 z-40 flex h-12 items-center justify-center rounded-full bg-whatsapp font-shop font-bold text-whatsapp-foreground shadow-lg shadow-whatsapp/30 ring-1 ring-gold/40"
    >
      לצפייה בדגמים בוואטסאפ
    </a>
    )}

    <footer className="border-t border-gold/15 py-3 px-4 pb-20 md:pb-3">
      <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm font-shop-body">
        <Link to="/shop" className="text-gold hover:underline">חנות</Link>
        <Link to="/terms" className="text-gold hover:underline">תקנון</Link>
        <Link to="/returns" className="text-gold hover:underline">החזרות</Link>
        <Link to="/accessibility" className="text-gold hover:underline">נגישות</Link>
      </nav>
    </footer>
  </div>
  );
};

export default DailyScarves;
