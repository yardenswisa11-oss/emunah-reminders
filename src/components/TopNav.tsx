import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import UserMenu from "@/components/UserMenu";
import MainMenu from "@/components/MainMenu";
import logo from "@/assets/logo.png";
import logoShop from "@/assets/logo-shop.png";

const TopNav = () => {
  const scrollTop = () => window.scrollTo({ top: 0, behavior: "smooth" });
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const isShop = location.pathname.startsWith("/shop") || location.pathname.startsWith("/product");
  const currentLogo = isShop ? logoShop : logo;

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

      <div className="relative max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <button
          onClick={scrollTop}
          className="flex items-center gap-3 group"
          aria-label="באמונה שלמה - בית"
        >
          <div className="relative shrink-0">
            <img
              src={currentLogo}
              alt="באמונה שלמה"
              width={200}
              height={112}
              style={{ mixBlendMode: "lighten" }}
              className="relative h-20 sm:h-24 w-auto object-contain transition-all duration-500"
            />
          </div>
          {isShop && (
            <span className="font-display text-lg sm:text-2xl font-bold text-gradient-gold leading-tight">
              חנות כיסויי ראש
            </span>
          )}
        </button>

        <div className="flex items-center gap-2">
          <UserMenu />
          <MainMenu />
        </div>
      </div>
    </header>
  );
};

export default TopNav;
