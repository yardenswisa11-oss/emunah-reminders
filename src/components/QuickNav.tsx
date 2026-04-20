import { Home, Sparkles, BookOpen, Moon, Droplet, ScrollText, Bell, Calendar, Star, HandCoins, BookMarked } from "lucide-react";
import { Card } from "@/components/ui/card";

const NAV_ITEMS = [
  { id: "prayers", label: "תהילים יומי", icon: BookMarked },
  { id: "omer", label: "ספירת העומר", icon: Sparkles },
  { id: "parasha", label: "פרשת השבוע", icon: BookOpen },
  { id: "rosh-chodesh", label: "ראש חודש", icon: Moon },
  { id: "tahara", label: "ספירת טהרה", icon: Droplet },
  { id: "halachot", label: "הלכות", icon: ScrollText },
  { id: "reminders", label: "תזכורות", icon: Bell },
  { id: "calendar", label: "יומן עברי", icon: Calendar },
  { id: "segulot", label: "סגולות", icon: Star },
  { id: "pidyon", label: "פדיון צדקה", icon: HandCoins },
];

const QuickNav = () => {
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section className="px-4 py-6 max-w-5xl mx-auto">
      <Card className="border-primary/30 shadow-gold-lg bg-gradient-to-br from-card via-card to-primary/5 p-5">
        <h2 className="text-center text-xl font-heading font-bold text-secondary mb-4">
          ניווט מהיר
        </h2>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={(e) => handleClick(e, item.id)}
                className="flex flex-col items-center justify-center gap-2 p-3 rounded-xl border-2 border-border bg-card hover:border-primary hover:bg-primary/5 transition-all hover:scale-105 active:scale-95 shadow-sm"
                aria-label={item.label}
              >
                <div className="w-11 h-11 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
                  <Icon className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="text-xs font-semibold text-secondary text-center leading-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </Card>
    </section>
  );
};

export default QuickNav;
