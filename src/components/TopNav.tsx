import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Bell } from "lucide-react";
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
                height={112}
                style={{ mixBlendMode: "lighten" }}
                className="relative h-20 w-auto max-w-[160px] object-contain transition-all duration-500 sm:h-24 sm:max-w-none"
              />
              {/* Gold bell badge — sits next to the crown in the logo */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-1 -left-1 sm:-top-2 sm:-left-2 inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-gold shadow-[0_0_12px_hsl(var(--gold)/0.7)] border border-gold/60 animate-pulse-glow"
              >
                <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-navy-deep" strokeWidth={2.5} fill="currentColor" />
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-destructive border border-background" />
              </span>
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
