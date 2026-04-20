import { Home, Sparkles, BookOpen, Moon, Droplet, ScrollText, Bell, Calendar, Star, HandCoins, BookMarked } from "lucide-react";
import UserMenu from "@/components/UserMenu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import logo from "@/assets/logo.png";

const NAV_ITEMS = [
  { id: "hero", label: "בית", icon: Home },
  { id: "prayers", label: "תהילים יומי", icon: BookMarked },
  { id: "omer", label: "ספירת העומר", icon: Sparkles },
  { id: "parasha", label: "פרשת השבוע", icon: BookOpen },
  { id: "rosh-chodesh", label: "ראש חודש", icon: Moon },
  { id: "tahara", label: "ספירת טהרה", icon: Droplet },
  { id: "halachot", label: "הלכות", icon: ScrollText },
  { id: "reminders", label: "תזכורות", icon: Bell },
  { id: "calendar", label: "יומן", icon: Calendar },
  { id: "segulot", label: "סגולות", icon: Star },
  { id: "pidyon", label: "פדיון צדקה", icon: HandCoins },
];

const TopNav = () => {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-md border-b border-primary/20 shadow-sm">
      <div className="max-w-7xl mx-auto px-2 sm:px-4 py-2 flex items-center justify-between gap-2">
        {/* Logo */}
        <a
          href="#hero"
          onClick={(e) => handleClick(e, "hero")}
          className="flex-shrink-0 flex items-center gap-2"
          aria-label="בית"
        >
          <img src={logo} alt="באמונה שלמה" className="w-9 h-9 rounded-full" />
        </a>

        {/* Icon nav - always visible, scrollable on mobile */}
        <TooltipProvider delayDuration={150}>
          <nav className="flex-1 flex items-center justify-center gap-0.5 sm:gap-1 overflow-x-auto scrollbar-none">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Tooltip key={item.id}>
                  <TooltipTrigger asChild>
                    <a
                      href={`#${item.id}`}
                      onClick={(e) => handleClick(e, item.id)}
                      className="flex-shrink-0 p-2 sm:p-2.5 rounded-lg text-secondary hover:text-primary-foreground hover:bg-primary transition-all hover:scale-110 active:scale-95"
                      aria-label={item.label}
                    >
                      <Icon className="w-5 h-5" />
                    </a>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="font-semibold">
                    {item.label}
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </nav>
        </TooltipProvider>

        <div className="flex-shrink-0">
          <UserMenu />
        </div>
      </div>
    </header>
  );
};

export default TopNav;
