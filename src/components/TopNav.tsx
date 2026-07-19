import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Share2, ShoppingBag } from "lucide-react";
import UserMenu from "@/components/UserMenu";
import NotificationsBell from "@/components/NotificationsBell";
import MainMenu from "@/components/MainMenu";
import StreakBadge from "@/components/StreakBadge";
import CandleLightingFloat from "@/components/CandleLightingFloat";
import { shareNative, getPublicAppUrl } from "@/lib/share";
import logo from "@/assets/logo-new.png";


const TopNav = () => {
  const scrollTop = () => window.scrollTo({ top: 0, behavior: "smooth" });
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const isShop = location.pathname.startsWith("/shop") || location.pathname.startsWith("/product");
  const currentLogo = logo;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className="sticky top-0 z-50 border-b border-gold/20 shadow-elegant"
      style={{ backgroundColor: "#000000" }}
    >
      <div className="h-[2px] bg-gradient-to-r from-transparent via-gold to-transparent" />

      {!isShop && (
        <div className="max-w-7xl mx-auto px-3 sm:px-4 pt-1.5 flex justify-end">
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-navy-deep bg-gradient-gold border border-gold px-3 py-1 rounded-full shadow-gold hover:shadow-gold-lg hover:scale-105 transition-all"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            חזרה לחנות מטפחות
          </Link>
        </div>
      )}

      <div className="relative max-w-7xl mx-auto px-3 sm:px-4 pt-3 pb-2 sm:py-3 flex flex-col items-stretch gap-0 sm:flex-row-reverse sm:items-center sm:justify-between sm:gap-1.5">
        {/* Secondary bar — floats centered on the gold dividing line */}
        <div className="relative flex items-center justify-center sm:justify-end pb-5 sm:pb-0">
          {/* gold divider line (mobile only) */}
          <div className="absolute inset-x-[-12px] bottom-2 sm:hidden h-px bg-gradient-to-r from-transparent via-gold/70 to-transparent" />
          {/* tiny ornamental diamonds at the line edges */}
          <span className="absolute right-0 bottom-[5px] sm:hidden w-1.5 h-1.5 rotate-45 bg-gold/80 shadow-[0_0_8px_hsl(var(--gold)/0.7)]" />
          <span className="absolute left-0 bottom-[5px] sm:hidden w-1.5 h-1.5 rotate-45 bg-gold/80 shadow-[0_0_8px_hsl(var(--gold)/0.7)]" />
          <div className="relative z-10 flex items-center gap-1 flex-nowrap justify-center px-2 py-0.5 rounded-full border border-gold/50 bg-navy-deep/95 backdrop-blur-md shadow-gold animate-pulse-glow">
            <CandleLightingFloat />
            <NotificationsBell />
            <StreakBadge />
            <button
              onClick={() => {
                const shopShare = {
                  title: "באמונה שלמה — חנות מטפחות מעוצבות",
                  text: "באמונה שלמה — חנות מטפחות וכיסויי ראש מעוצבים 👑\n\nקולקציית פרימיום בעבודת יד, בדים נבחרים ועיטורים ייחודיים — לכל אישה שרוצה להרגיש מלכה.\n\n🛍️ היכנסי לגלות את הקולקציה:",
                  url: getPublicAppUrl("/shop"),
                };
                const appShare = {
                  title: "באמונה שלמה",
                  text: "באמונה שלמה — אפליקציית תזכורות דתיות וניהול אורח חיים יהודי 🕊️\n\nתפילות יומיות, ברכות, ספירת העומר, פרשת השבוע, ראש חודש, סגולות, הלכות, תזכורות לתפילה ועוד — הכול במקום אחד.\n\n📱 מומלץ לפתוח בדפדפן Chrome (או כל דפדפן אחר) לפני התקנת האפליקציה למסך הבית.",
                  url: getPublicAppUrl(),
                };
                const s = isShop ? shopShare : appShare;
                shareNative(s.text, s.title, s.url);
              }}
              aria-label={isShop ? "שתפי את החנות" : "שתף את האפליקציה"}
              className="relative w-10 h-10 rounded-full flex items-center justify-center text-gold hover:bg-gold/10 transition-colors"
            >
              <Share2 className="w-5 h-5" />
            </button>
            <div className="hidden sm:block">
              <MainMenu />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 sm:flex sm:items-center sm:gap-3 pt-2 sm:pt-0">
          <div className="sm:hidden justify-self-start">
            <MainMenu />
          </div>
          <button
            onClick={scrollTop}
            className="flex items-center justify-center group shrink-0 justify-self-center"
            aria-label="באמונה שלמה - בית"
          >
            <div className="relative shrink-0">
              <img
                src={currentLogo}
                alt="באמונה שלמה"
                width={200}
                height={200}
                style={{ mixBlendMode: "lighten" }}
                className="relative h-24 w-auto max-w-[200px] object-contain transition-all duration-500 sm:h-32 sm:max-w-none drop-shadow-[0_0_12px_hsl(var(--gold)/0.4)]"
              />
            </div>

          </button>
          <div className="justify-self-end">
            <UserMenu />
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopNav;
