import { useEffect, useState } from "react";
import UserMenu from "@/components/UserMenu";
import MainMenu from "@/components/MainMenu";
import logo from "@/assets/logo.png";

const TopNav = () => {
  const scrollTop = () => window.scrollTo({ top: 0, behavior: "smooth" });
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const hue = (scrollY * 0.6) % 360;
  const headerStyle: React.CSSProperties = {
    backgroundImage: `linear-gradient(135deg,
      hsl(${hue}, 50%, 12%) 0%,
      hsl(${(hue + 40) % 360}, 55%, 18%) 50%,
      hsl(${(hue + 80) % 360}, 50%, 12%) 100%)`,
    transition: "background-image 0.4s ease-out",
  };

  return (
    <header
      className="sticky top-0 z-50 backdrop-blur-xl border-b border-gold/30 shadow-elegant"
      style={headerStyle}
    >
      <div className="h-[2px] bg-gradient-to-r from-transparent via-gold to-transparent" />

      <div
        className="pointer-events-none absolute inset-0 opacity-40 mix-blend-overlay animate-gradient-shift"
        style={{
          backgroundImage:
            "linear-gradient(120deg, hsl(var(--gold) / 0.35), hsl(var(--royal-purple) / 0.35), hsl(var(--navy-light) / 0.35), hsl(var(--gold) / 0.35))",
          backgroundSize: "300% 300%",
        }}
      />

      <div className="relative max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <button
          onClick={scrollTop}
          className="flex items-center gap-2 group"
          aria-label="באמונה שלמה - בית"
        >
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-gold/20 blur-md opacity-60 group-hover:opacity-100 transition-opacity" />
            <img
              src={logo}
              alt="באמונה שלמה"
              width={200}
              height={112}
              className="relative h-16 sm:h-20 w-auto object-contain drop-shadow-[0_2px_10px_rgba(212,165,82,0.5)]"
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
