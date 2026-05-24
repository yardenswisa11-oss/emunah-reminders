import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import UserMenu from "@/components/UserMenu";
import NotificationsBell from "@/components/NotificationsBell";
import MainMenu from "@/components/MainMenu";
import StreakBadge from "@/components/StreakBadge";
import CandleLightingFloat from "@/components/CandleLightingFloat";
import logo from "@/assets/logo.png";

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

      <div className="relative max-w-7xl mx-auto px-3 sm:px-4 py-2 sm:py-3 flex flex-col items-stretch gap-2 sm:flex-row-reverse sm:items-center sm:justify-between sm:gap-1.5">
        <div className="flex items-center justify-center sm:justify-end gap-1.5 flex-wrap border-b border-gold/15 pb-2 sm:border-0 sm:pb-0">
          <CandleLightingFloat />
          <NotificationsBell />
          <StreakBadge />
          <div className="hidden sm:block">
            <MainMenu />
          </div>
        </div>

        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 sm:flex sm:items-center sm:gap-3">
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
                height={112}
                style={{ mixBlendMode: "lighten" }}
                className="relative h-20 w-auto max-w-[160px] object-contain transition-all duration-500 sm:h-24 sm:max-w-none"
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
