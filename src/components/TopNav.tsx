import UserMenu from "@/components/UserMenu";
import MainMenu from "@/components/MainMenu";
import logo from "@/assets/logo.png";

const TopNav = () => {
  const scrollTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-gradient-to-b from-navy-deep/95 to-navy/95 border-b border-gold/30 shadow-elegant">
      {/* Top decorative gold line */}
      <div className="h-[2px] bg-gradient-to-r from-transparent via-gold to-transparent" />

      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <button
          onClick={scrollTop}
          className="flex items-center gap-2 group"
          aria-label="באמונה שלמה - בית"
        >
          <div className="relative">
            {/* Subtle glow behind logo */}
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
