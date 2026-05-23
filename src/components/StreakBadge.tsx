import { Trophy } from "lucide-react";
import { useStreak } from "@/hooks/useStreak";
import { useAuth } from "@/hooks/useAuth";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const StreakBadge = () => {
  const { user } = useAuth();
  const { streak } = useStreak();

  if (!user || !streak || streak.current_streak < 1) return null;

  const n = streak.current_streak;
  const isHot = n >= 7;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          aria-label={`רצף ${n} ימים`}
          className="relative flex items-center gap-1 px-2 h-8 rounded-full bg-gradient-to-br from-amber-500/20 to-orange-600/20 border border-amber-400/40 text-amber-300 hover:from-amber-500/30 hover:to-orange-600/30 transition-colors"
        >
          <Trophy className={`w-4 h-4 ${isHot ? "text-amber-200 drop-shadow-[0_0_4px_rgba(251,191,36,0.7)]" : ""}`} />
          <span className="text-xs font-bold">{n}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        dir="rtl"
        className="w-64 p-4 bg-navy-deep border-gold/40 text-warm-white"
      >
        <div className="flex items-center gap-2 mb-2">
          <Trophy className="w-5 h-5 text-amber-300" />
          <h4 className="font-bold text-gold">רצף יומי</h4>
        </div>
        <p className="text-sm leading-relaxed">
          את כבר <span className="font-bold text-amber-300">{n}</span> ימים ברצף
          איתנו 🙌
        </p>
        {streak.longest_streak > n && (
          <p className="text-xs text-warm-white/70 mt-2">
            השיא שלך: {streak.longest_streak} ימים — בואי תשברי אותו!
          </p>
        )}
        {n >= 7 && (
          <p className="text-xs text-amber-200 mt-2">
            שבוע שלם! המשיכי כך — כל יום הוא מצווה. 🔥
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
};

export default StreakBadge;
