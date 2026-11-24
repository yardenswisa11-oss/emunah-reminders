import { Sparkles, BookOpen, Moon, Droplet, ScrollText, Bell, Calendar, Star, HandCoins, BookMarked, Flame, ShoppingBag, Sun, BookOpenCheck, Trophy, Heart, BookHeart, Footprints, GraduationCap, MessageCircle, Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useNavigate } from "@/lib/router-compat";
import { useAuth } from "@/hooks/useAuth";
import { scrollToSectionAfterLayoutSettles, updateHashWithoutNativeScroll } from "@/lib/scrollToSection";

type NavItem = { id: string; label: string; icon: any; route?: string; comingSoon?: boolean; femaleOnly?: boolean };

const NAV_ITEMS: NavItem[] = [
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

const QuickNav = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const isFemale = profile?.gender === "female";
  const items = NAV_ITEMS.filter((i) => !i.femaleOnly || isFemale);
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>, item: NavItem) => {
    e.preventDefault();
    if (item.comingSoon) return;
    if (item.route) {
      navigate(item.route);
      return;
    }
    updateHashWithoutNativeScroll(item.id);
    scrollToSectionAfterLayoutSettles(item.id);
  };

  return (
    <section className="px-4 py-8 max-w-5xl mx-auto">
      <Card className="relative border-0 shadow-gold-lg bg-gradient-parchment overflow-hidden">
        {/* Ornate gold double border */}
        <div className="absolute inset-0 rounded-lg border border-gold/40 pointer-events-none" />
        <div className="absolute inset-[4px] rounded-lg border border-gold/20 pointer-events-none" />

        {/* Subtle background ornament */}
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-64 bg-gold/10 rounded-full blur-3xl" />

        <div className="relative p-6 sm:p-8">
          {/* Header with ornaments */}
          <div className="text-center mb-6">
            <div className="flex items-center justify-center gap-3 mb-2">
              <div className="h-px w-12 bg-gradient-to-l from-gold to-transparent" />
              <Sparkles className="w-4 h-4 text-gold" />
              <div className="h-px w-12 bg-gradient-to-r from-gold to-transparent" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-gradient-gold tracking-wide">
              שערי הקודש
            </h2>
            <p className="text-xs text-muted-foreground/80 tracking-[0.15em] uppercase mt-1">
              ניווט מהיר
            </p>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={(e) => handleClick(e, item)}
                  disabled={item.comingSoon}
                  className={`group relative flex flex-col items-center justify-center gap-2.5 p-3 rounded-xl border border-gold/20 bg-card/60 backdrop-blur-xs transition-all duration-300 active:scale-95 ${
                    item.comingSoon
                      ? "opacity-60 cursor-not-allowed"
                      : "hover:border-gold hover:bg-card hover:shadow-gold hover:-translate-y-1"
                  }`}
                  aria-label={item.label}
                >
                  <div className="relative">
                    <div className="absolute inset-0 bg-gold/30 rounded-full blur-md opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="relative w-12 h-12 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold group-hover:shadow-divine transition-shadow">
                      <Icon className="w-5 h-5 text-navy-deep" strokeWidth={2.2} />
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-foreground text-center leading-tight">
                    {item.label}
                  </span>
                  {item.comingSoon && (
                    <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold text-navy-deep shadow-sm whitespace-nowrap">
                      בקרוב
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </Card>
    </section>
  );
};

export default QuickNav;
