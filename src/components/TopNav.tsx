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
      className={`sticky top-0 z-50 backdrop-blur-xl border-b shadow-elegant transition-colors duration-500 ${
        scrolled
          ? "bg-gradient-to-b from-warm-white/95 to-cream/95 border-gold/50"
          : "bg-gradient-to-b from-navy-deep/95 to-navy/95 border-gold/30"
      }`}
    >
      <div className="h-[2px] bg-gradient-to-r from-transparent via-gold to-transparent" />

      <div className="relative max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <button
          onClick={scrollTop}
          className="flex items-center gap-2 group"
          aria-label="באמונה שלמה - בית"
        >
          <div className="relative">
            <div className={`absolute inset-0 rounded-full blur-md transition-all duration-500 ${
              scrolled ? "bg-gold/40 opacity-90" : "bg-gold/20 opacity-60"
            } group-hover:opacity-100`} />
            <img
              src={currentLogo}
              alt="באמונה שלמה"
              width={200}
              height={112}
              className={`relative ${isShop ? "h-24 sm:h-28" : "h-16 sm:h-20"} w-auto object-contain transition-all duration-500 ${
                scrolled
                  ? "drop-shadow-[0_2px_12px_rgba(212,165,82,0.9)] [filter:drop-shadow(0_0_2px_rgba(11,16,38,0.6))_drop-shadow(0_2px_12px_rgba(212,165,82,0.9))]"
                  : "drop-shadow-[0_2px_10px_rgba(212,165,82,0.5)]"
              }`}
            />
          </div>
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
