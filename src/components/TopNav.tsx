import { useState } from "react";
import { Menu, X } from "lucide-react";
import UserMenu from "@/components/UserMenu";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { id: "hero", label: "🏠 בית" },
  { id: "omer", label: "ספירת העומר" },
  { id: "parasha", label: "פרשת השבוע" },
  { id: "rosh-chodesh", label: "ראש חודש" },
  { id: "tahara", label: "ספירת טהרה" },
  { id: "halachot", label: "הלכות" },
  { id: "reminders", label: "תזכורות" },
  { id: "calendar", label: "📅 יומן" },
  { id: "segulot", label: "סגולות" },
  { id: "pidyon", label: "פדיון צדקה" },
];

const TopNav = () => {
  const [open, setOpen] = useState(false);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      setOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-background/90 backdrop-blur-md border-b border-primary/20 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between gap-2">
        {/* Mobile toggle */}
        <button
          onClick={() => setOpen((v) => !v)}
          className="lg:hidden p-2 rounded-md text-secondary hover:bg-primary/10 transition"
          aria-label="פתחי תפריט"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        {/* Desktop nav */}
        <nav className="hidden lg:flex items-center gap-1 flex-1 justify-center">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => handleClick(e, item.id)}
              className="px-3 py-2 text-sm font-semibold text-secondary hover:text-primary hover:bg-primary/10 rounded-md transition-colors whitespace-nowrap"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex-shrink-0">
          <UserMenu />
        </div>
      </div>

      {/* Mobile menu */}
      <nav
        className={cn(
          "lg:hidden overflow-hidden transition-all duration-300 border-t border-primary/10",
          open ? "max-h-[500px]" : "max-h-0",
        )}
      >
        <div className="px-4 py-2 flex flex-col gap-1 bg-background/95">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => handleClick(e, item.id)}
              className="px-3 py-2.5 text-base font-semibold text-secondary hover:text-primary hover:bg-primary/10 rounded-md transition-colors text-right"
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>
    </header>
  );
};

export default TopNav;
