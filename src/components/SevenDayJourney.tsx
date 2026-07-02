import { useEffect, useState } from "react";
import { Sparkles, Check, Loader2, RotateCcw, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { JOURNEYS, type Journey } from "@/lib/journeys";
import { cn } from "@/lib/utils";

interface JourneyRow {
  id: string;
  journey_key: string;
  current_day: number;
  last_completed_day: number;
  last_completed_date: string | null;
  is_completed: boolean;
}

const todayIso = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });

const SevenDayJourney = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [journeys, setJourneys] = useState<Record<string, JourneyRow>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("user_journeys")
        .select("*")
        .eq("user_id", user.id);
      if (cancelled) return;
      const map: Record<string, JourneyRow> = {};
      (data || []).forEach((r) => (map[r.journey_key] = r as JourneyRow));
      setJourneys(map);
      // Auto-select active journey
      const active = (data || []).find((r) => !r.is_completed);
      if (active) setSelectedKey(active.journey_key);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const startJourney = async (key: string) => {
    if (!user) return;
    setBusy(key);
    const { data, error } = await supabase
      .from("user_journeys")
      .upsert(
        {
          user_id: user.id,
          journey_key: key,
          current_day: 1,
          last_completed_day: 0,
          last_completed_date: null,
          is_completed: false,
          started_at: new Date().toISOString(),
        },
        { onConflict: "user_id,journey_key" },
      )
      .select()
      .single();
    setBusy(null);
    if (error || !data) {
      toast({ title: "שגיאה", variant: "destructive" });
      return;
    }
    setJourneys((prev) => ({ ...prev, [key]: data as JourneyRow }));
    setSelectedKey(key);
    toast({ title: "המסע התחיל ✨", description: "יום 1 — בהצלחה!" });
  };

  const completeDay = async (j: Journey, row: JourneyRow) => {
    if (!user) return;
    if (row.last_completed_date === todayIso()) {
      toast({ title: "כבר סימנת היום 🙏", description: "נתראה מחר ליום הבא" });
      return;
    }
    setBusy(j.key);
    const nextDay = row.last_completed_day + 1;
    const isDone = nextDay >= j.days.length;
    const { data, error } = await supabase
      .from("user_journeys")
      .update({
        last_completed_day: nextDay,
        current_day: Math.min(nextDay + 1, j.days.length),
        last_completed_date: todayIso(),
        is_completed: isDone,
      })
      .eq("id", row.id)
      .select()
      .single();
    setBusy(null);
    if (error || !data) {
      toast({ title: "שגיאה", variant: "destructive" });
      return;
    }
    setJourneys((prev) => ({ ...prev, [j.key]: data as JourneyRow }));
    if (isDone) {
      toast({ title: "סיימת את המסע! 🏆", description: `${j.title} — כל הכבוד!` });
    } else {
      toast({ title: `יום ${nextDay} הושלם ✨`, description: "נתראה מחר ליום הבא" });
    }
  };

  const resetJourney = async (key: string) => {
    if (!user) return;
    const row = journeys[key];
    if (!row) return;
    setBusy(key);
    await supabase.from("user_journeys").delete().eq("id", row.id);
    setBusy(null);
    setJourneys((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (selectedKey === key) setSelectedKey(null);
  };

  if (!user) {
    return (
      <section id="journeys" className="mx-auto max-w-2xl px-4 py-8 scroll-mt-24">
        <div className="rounded-2xl border border-indigo-400/30 bg-gradient-to-br from-indigo-950/50 to-navy-deep p-6 text-center">
          <Sparkles className="w-7 h-7 text-indigo-300 mx-auto mb-2" />
          <h3 className="text-lg font-bold text-indigo-100 mb-1">מסעות של 7 ימים</h3>
          <p className="text-warm-white/80 text-sm">התחברי כדי להתחיל מסע אישי</p>
        </div>
      </section>
    );
  }

  const selected = selectedKey ? JOURNEYS.find((j) => j.key === selectedKey) : null;
  const selectedRow = selected ? journeys[selected.key] : null;

  return (
    <section id="journeys" className="mx-auto max-w-2xl px-4 py-8 scroll-mt-24">
      <div className="text-center mb-5">
        <Sparkles className="w-7 h-7 text-indigo-300 mx-auto mb-2" />
        <h2 className="text-2xl font-bold text-indigo-100">מסעות של 7 ימים</h2>
        <p className="text-warm-white/80 text-sm mt-1">
          בחרי תחום אחד והשקיעי בו שבוע — צעד קטן כל יום
        </p>
      </div>

      {loading ? (
        <div className="text-center text-warm-white/60 py-6">
          <Loader2 className="w-5 h-5 animate-spin mx-auto" />
        </div>
      ) : (
        <>
          {/* Journey selector */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
            {JOURNEYS.map((j) => {
              const row = journeys[j.key];
              const isActive = selectedKey === j.key;
              return (
                <button
                  key={j.key}
                  onClick={() => setSelectedKey(j.key)}
                  className={cn(
                    "text-right rounded-xl border p-3 transition-all bg-gradient-to-br",
                    j.color,
                    isActive && "ring-2 ring-gold/60 scale-[1.02]",
                  )}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-2xl">{j.emoji}</span>
                    {row?.is_completed && <Trophy className="w-4 h-4 text-gold" />}
                    {row && !row.is_completed && (
                      <span className="text-[10px] font-bold text-warm-white/70 bg-black/30 rounded-full px-2 py-0.5">
                        יום {Math.min(row.last_completed_day + 1, j.days.length)}/7
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-warm-white">{j.title}</p>
                  <p className="text-[11px] text-warm-white/70 mt-0.5">{j.description}</p>
                </button>
              );
            })}
          </div>

          {/* Selected journey detail */}
          {selected && (
            <div className={cn("rounded-2xl border bg-gradient-to-br p-5", selected.color)}>
              {!selectedRow ? (
                <div className="text-center">
                  <p className="text-sm text-warm-white/90 mb-3">
                    מוכנה להתחיל את {selected.title}?
                  </p>
                  <button
                    onClick={() => startJourney(selected.key)}
                    disabled={busy === selected.key}
                    className="inline-flex items-center gap-2 rounded-full bg-gold/20 hover:bg-gold/30 border border-gold/40 text-gold px-5 py-2.5 text-sm font-bold disabled:opacity-50"
                  >
                    {busy === selected.key ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    מתחילה את המסע
                  </button>
                </div>
              ) : selectedRow.is_completed ? (
                <div className="text-center">
                  <Trophy className="w-10 h-10 text-gold mx-auto mb-2" />
                  <p className="text-lg font-bold text-warm-white mb-1">סיימת את המסע! 🏆</p>
                  <p className="text-sm text-warm-white/80 mb-3">
                    7 ימים של {selected.title} — כל הכבוד
                  </p>
                  <button
                    onClick={() => resetJourney(selected.key)}
                    className="inline-flex items-center gap-1.5 text-xs text-warm-white/70 hover:text-warm-white"
                  >
                    <RotateCcw className="w-3 h-3" />
                    התחילי שוב
                  </button>
                </div>
              ) : (
                <>
                  {(() => {
                    const dayIdx = Math.min(selectedRow.last_completed_day, selected.days.length - 1);
                    const day = selected.days[dayIdx];
                    const doneToday = selectedRow.last_completed_date === todayIso();
                    return (
                      <>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-warm-white/80 bg-black/30 rounded-full px-2.5 py-1">
                            יום {day.day} מתוך 7
                          </span>
                          <div className="flex gap-1">
                            {selected.days.map((d) => (
                              <span
                                key={d.day}
                                className={cn(
                                  "w-2 h-2 rounded-full",
                                  d.day <= selectedRow.last_completed_day
                                    ? "bg-gold"
                                    : "bg-warm-white/20",
                                )}
                              />
                            ))}
                          </div>
                        </div>
                        <h4 className="text-lg font-bold text-warm-white mb-2">{day.title}</h4>
                        <p className="text-sm text-warm-white/90 leading-relaxed mb-4">
                          {day.body}
                        </p>
                        <button
                          onClick={() => completeDay(selected, selectedRow)}
                          disabled={doneToday || busy === selected.key}
                          className={cn(
                            "w-full inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition-colors",
                            doneToday
                              ? "bg-emerald-600/20 text-emerald-200 border-emerald-500/40"
                              : "bg-gold/20 hover:bg-gold/30 text-gold border-gold/40",
                          )}
                        >
                          {busy === selected.key ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Check className="w-4 h-4" />
                          )}
                          {doneToday ? "סימנת היום ✓" : day.action}
                        </button>
                      </>
                    );
                  })()}
                </>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default SevenDayJourney;
