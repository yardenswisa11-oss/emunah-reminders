import { useEffect, useMemo, useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useGender } from "@/hooks/useGender";
import { getMissionOfDay, todayIsoIsrael } from "@/lib/dailyMissions";
import { cn } from "@/lib/utils";
import SpeakButton from "@/components/SpeakButton";

const DailyMission = () => {
  const { user, profile } = useAuth();
  const { g } = useGender();
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const today = todayIsoIsrael();
  const mission = useMemo(
    () => getMissionOfDay(new Date(), profile?.gender ?? null),
    [profile?.gender],
  );

  useEffect(() => {
    if (!user) {
      setDone(false);
      return;
    }
    let cancelled = false;
    supabase
      .from("daily_mission_completions")
      .select("id")
      .eq("user_id", user.id)
      .eq("mission_date", today)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setDone(!!data);
      });
    return () => {
      cancelled = true;
    };
  }, [user, today]);

  const markDone = async () => {
    if (!user || done || loading) return;
    setLoading(true);
    setDone(true);
    const { error } = await supabase
      .from("daily_mission_completions")
      .insert({
        user_id: user.id,
        mission_date: today,
        mission_key: mission.key,
      });
    if (error) setDone(false);
    setLoading(false);
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-6">
        <div className="rounded-2xl border border-gold/30 bg-gradient-to-br from-navy-deep to-black p-5 text-center">
          <Sparkles className="w-6 h-6 text-gold mx-auto mb-2" />
          <p className="text-warm-white/80 text-sm">
            {g("התחברי כדי לקבל משימה רוחנית קטנה בכל יום", "התחבר כדי לקבל משימה רוחנית קטנה בכל יום")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-md px-4 py-6">
      <div
        className={cn(
          "rounded-2xl border p-5 transition-all duration-500",
          done
            ? "border-emerald-500/40 bg-gradient-to-br from-emerald-950/50 to-navy-deep"
            : "border-gold/40 bg-gradient-to-br from-navy-deep to-black shadow-elegant",
        )}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-gold" />
            <span className="text-xs font-bold text-gold uppercase tracking-wide">
              המשימה שלך להיום
            </span>
          </div>
          <SpeakButton text={`${mission.title}. ${mission.description}`} label={g("הקריאי", "הקרא")} />
        </div>

        <div className="flex items-start gap-3 mb-3">
          <span className="text-3xl shrink-0">{mission.emoji}</span>
          <div className="flex-1">
            <h3 className="font-bold text-warm-white text-lg leading-tight">
              {mission.title}
            </h3>
            <p className="text-sm text-warm-white/80 mt-1 leading-snug">
              {mission.description}
            </p>
          </div>
        </div>

        <button
          onClick={markDone}
          disabled={done || loading}
          className={cn(
            "w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-all",
            done
              ? "bg-emerald-600/30 text-emerald-200 border border-emerald-500/50 cursor-default"
              : "bg-gold/20 hover:bg-gold/30 text-gold border border-gold/40 active:scale-95",
          )}
        >
          {done ? (
            <>
              <Check className="w-4 h-4" />
              עשיתי את זה היום — כל הכבוד! 💛
            </>
          ) : (
            g("סמני כשעשית ✓", "סמן כשעשית ✓")
          )}
        </button>
      </div>
    </section>
  );
};

export default DailyMission;
