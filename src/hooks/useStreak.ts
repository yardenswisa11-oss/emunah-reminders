import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface StreakData {
  current_streak: number;
  longest_streak: number;
  last_active_date: string | null;
}

const TOUCH_KEY = "streak_touched_date";

export const useStreak = () => {
  const { user } = useAuth();
  const [streak, setStreak] = useState<StreakData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setStreak(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const load = async () => {
      const todayIsrael = new Date().toLocaleDateString("en-CA", {
        timeZone: "Asia/Jerusalem",
      });
      const lastTouch = localStorage.getItem(TOUCH_KEY);

      // Only touch once per day per device
      if (lastTouch !== todayIsrael) {
        const { data, error } = await supabase.rpc("touch_streak");
        if (!error && data && data[0] && !cancelled) {
          localStorage.setItem(TOUCH_KEY, todayIsrael);
          setStreak(data[0] as StreakData);
          setLoading(false);
          return;
        }
      }

      const { data } = await supabase
        .from("user_streaks")
        .select("current_streak, longest_streak, last_active_date")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!cancelled) {
        setStreak((data as StreakData) ?? {
          current_streak: 0,
          longest_streak: 0,
          last_active_date: null,
        });
        setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  return { streak, loading };
};
