import UserMenu from "@/components/UserMenu";
import logo from "@/assets/logo.png";

const TopNav = () => {
  const scrollTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-md border-b border-primary/20 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <button
          onClick={scrollTop}
          className="flex items-center gap-3"
          aria-label="בית"
        >
          <img src={logo} alt="באמונה שלמה" className="w-10 h-10 rounded-full" />
          <span className="font-heading font-bold text-lg text-secondary hidden sm:inline">
            באמונה שלמה
          </span>
        </button>

        <UserMenu />
      </div>
    </header>
  );
};

export default TopNav;
