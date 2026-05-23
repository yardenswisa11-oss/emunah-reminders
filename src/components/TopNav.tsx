import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import UserMenu from "@/components/UserMenu";
import NotificationsBell from "@/components/NotificationsBell";
import MainMenu from "@/components/MainMenu";
import StreakBadge from "@/components/StreakBadge";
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

      <div className="relative max-w-7xl mx-auto px-2 sm:px-4 py-2 sm:py-3 flex items-center justify-between gap-2 overflow-hidden">
        <button
          onClick={scrollTop}
          className="flex items-center gap-3 group shrink-0"
          aria-label="באמונה שלמה - בית"
        >
          <div className="relative shrink-0">
            <img
              src={currentLogo}
              alt="באמונה שלמה"
              width={200}
              height={112}
              style={{ mixBlendMode: "lighten" }}
              className="relative h-14 w-auto max-w-[92px] object-contain transition-all duration-500 sm:h-24 sm:max-w-none"
            />
          </div>
        </button>

        <div className="flex min-w-0 shrink items-center justify-end gap-0.5 sm:gap-1.5 [&_[aria-label^='רצף']]:h-9 [&_[aria-label^='רצף']]:px-1.5 sm:[&_[aria-label^='רצף']]:px-2">
          <NotificationsBell />
          <StreakBadge />
          <UserMenu />
          <MainMenu />
        </div>
      </div>
    </header>
  );
};

export default TopNav;
