import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Menu,
  Home,
  Sparkles,
  BookOpen,
  Moon,
  Droplet,
  ScrollText,
  Bell,
  Calendar,
  Star,
  HandCoins,
  BookMarked,
  Flame,
  ShoppingBag,
  MessageCircle,
  GraduationCap,
  Sun,
  BookOpenCheck,
  Trophy,
  BookHeart,
  Heart,
  Footprints,
  Clock,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/useAuth";

type Item = { id: string; label: string; icon: LucideIcon; route?: string; comingSoon?: boolean; femaleOnly?: boolean; highlight?: boolean };

const ITEMS: Item[] = [
  { id: "home", label: "דף הבית", icon: Home, route: "/", highlight: true },
  { id: "prayer-times", label: "זמני תפילות", icon: Clock },
  { id: "reminders", label: "תזכורות", icon: Bell },
  { id: "personal-reminders", label: "תזכורות אישיות", icon: BookMarked },
  { id: "hilulot", label: "נר לצדיקים", icon: Flame },

  { id: "halacha-chat", label: "שאל את הרב", icon: MessageCircle, comingSoon: true },
  { id: "daily-companion", label: "ליווי יומי", icon: Sun },
  { id: "bedtime", label: "קריאת שמע", icon: Moon },
  { id: "journals", label: "יומנים וניסים", icon: BookHeart },
  { id: "prayer-wall", label: "קיר התפילה", icon: Heart },
  { id: "journeys", label: "מסע 7 ימים", icon: Footprints },
  { id: "daily-learning", label: "דף יומי", icon: BookOpenCheck },
  { id: "wheel", label: "כתר הברכות", icon: Trophy },
  { id: "torah-lessons", label: "שיעורי תורה", icon: GraduationCap },
  { id: "candles", label: "הדלקת נרות", icon: Flame },

  { id: "omer", label: "ספירת העומר", icon: Sparkles },
  { id: "parasha", label: "פרשת השבוע", icon: BookOpen, route: "/parasha" },
  { id: "rosh-chodesh", label: "ראש חודש", icon: Moon },
  { id: "tahara", label: "ספירת טהרה", icon: Droplet, femaleOnly: true },
  { id: "halachot", label: "הלכות", icon: ScrollText },
  { id: "calendar", label: "יומן עברי", icon: Calendar },
  { id: "segulot", label: "סגולות", icon: Star },
  { id: "pidyon", label: "פדיון צדקה", icon: HandCoins },
];

const MainMenu = () => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { profile } = useAuth();
  const isFemale = profile?.gender === "female";
  const items = ITEMS.filter((i) => !i.femaleOnly || isFemale);

  const handleClick = (item: Item) => {
    if (item.comingSoon) return;
    setOpen(false);
    if (item.route) {
      navigate(item.route);
      if (item.route === "/") {
        setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 350);
      }
      return;
    }
    const scrollToSection = () => {
      const el = document.getElementById(item.id);
      if (el) {
        const top = el.getBoundingClientRect().top + window.pageYOffset - 160;
        window.scrollTo({ top, behavior: "smooth" });
      }
    };
    if (location.pathname !== "/") {
      navigate(`/#${item.id}`);
    } else {
      // assign hash so listeners (e.g. HalachaChat) react to hashchange
      if (window.location.hash === `#${item.id}`) {
        window.location.hash = "";
      }
      window.location.hash = item.id;
      setTimeout(scrollToSection, 350);
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="תפריט ניווט"
          className="inline-flex items-center gap-1.5 px-3 sm:px-4 h-10 sm:h-11 rounded-full border-2 border-gold bg-gradient-gold text-navy-deep font-bold shadow-gold-lg hover:scale-105 hover:shadow-divine transition-all"
        >
          <Menu className="w-5 h-5" strokeWidth={2.6} />
          <span className="text-xs sm:text-sm">תפריט</span>
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="bg-gradient-to-b from-navy-deep to-navy border-l border-gold/40 w-[300px] sm:w-[360px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-gradient-gold font-heading text-2xl text-center">
            שערי הקודש
          </SheetTitle>
        </SheetHeader>

        <div className="mt-6 grid grid-cols-2 gap-2">
          {items.map((item) => {
            const Icon = item.icon;
            const isHome = item.id === "home";
            return (
              <button
                key={item.id}
                onClick={() => handleClick(item)}
                disabled={item.comingSoon}
                className={`group relative flex flex-col items-center gap-2 p-3 rounded-lg border transition-all ${
                  isHome
                    ? "border-emerald-400/40 bg-emerald-900/20 hover:bg-emerald-900/40 hover:border-emerald-400"
                    : item.comingSoon
                    ? "opacity-60 cursor-not-allowed border-gold/20 bg-card/10"
                    : "border-gold/20 bg-card/10 hover:bg-gold/20 hover:border-gold"
                }`}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shadow-gold ${
                  isHome ? "bg-gradient-to-br from-emerald-400 to-emerald-600" : "bg-gradient-gold"
                }`}>
                  <Icon className={`w-4 h-4 ${isHome ? "text-white" : "text-navy-deep"}`} strokeWidth={2.2} />
                </div>
                <span className={`text-sm font-bold text-center leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] ${
                  isHome ? "text-emerald-300" : "text-white"
                }`}>
                  {item.label}
                </span>
                {item.comingSoon && (
                  <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold text-navy-deep shadow whitespace-nowrap">
                    בקרוב
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default MainMenu;
