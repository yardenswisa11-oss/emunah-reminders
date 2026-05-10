import { useEffect, useMemo, useState } from "react";
import { BookMarked, Check, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// Tehillim daily division by day of month (1-30). On day 31 → use day 30.
// Standard chitat / Sefardi minhag: 30-day cycle
const DAILY_CHAPTERS: Record<number, number[]> = {
  1: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  2: [10, 11, 12, 13, 14, 15, 16, 17],
  3: [18, 19, 20, 21, 22],
  4: [23, 24, 25, 26, 27, 28],
  5: [29, 30, 31, 32, 33, 34],
  6: [35, 36, 37, 38],
  7: [39, 40, 41, 42, 43],
  8: [44, 45, 46, 47, 48],
  9: [49, 50, 51, 52, 53, 54],
  10: [55, 56, 57, 58, 59],
  11: [60, 61, 62, 63, 64, 65],
  12: [66, 67, 68],
  13: [69, 70, 71],
  14: [72, 73, 74, 75, 76],
  15: [77, 78],
  16: [79, 80, 81, 82],
  17: [83, 84, 85, 86, 87],
  18: [88, 89],
  19: [90, 91, 92, 93, 94, 95, 96],
  20: [97, 98, 99, 100, 101, 102, 103],
  21: [104, 105],
  22: [106, 107],
  23: [108, 109, 110, 111, 112],
  24: [113, 114, 115, 116, 117, 118],
  25: [119], // Aleph-Vav
  26: [119], // Zayin-Lamed
  27: [119], // Mem-Tzadi
  28: [120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134],
  29: [135, 136, 137, 138, 139],
  30: [140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150],
};

// Convert a number to Hebrew letters (gematria), e.g. 1 → א, 15 → טו, 119 → קיט
const toHebrewNumeral = (num: number): string => {
  if (num <= 0) return "";
  const letters: [number, string][] = [
    [400, "ת"], [300, "ש"], [200, "ר"], [100, "ק"],
    [90, "צ"], [80, "פ"], [70, "ע"], [60, "ס"], [50, "נ"], [40, "מ"], [30, "ל"], [20, "כ"], [10, "י"],
    [9, "ט"], [8, "ח"], [7, "ז"], [6, "ו"], [5, "ה"], [4, "ד"], [3, "ג"], [2, "ב"], [1, "א"],
  ];
  let result = "";
  let n = num;
  for (const [value, letter] of letters) {
    while (n >= value) {
      result += letter;
      n -= value;
    }
  }
  // Special cases: 15 = טו (not יה), 16 = טז (not יו)
  result = result.replace(/יה$/, "טו").replace(/יו$/, "טז");
  return result;
};

const todayKey = () => {
  const d = new Date();
  return d.toISOString().slice(0, 10);
};

const DailyPrayers = () => {
  const { user, loading: authLoading } = useAuth();
  const [completed, setCompleted] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);

  const dayOfMonth = new Date().getDate();
  const effectiveDay = dayOfMonth === 31 ? 30 : dayOfMonth;
  const chapters = useMemo(() => DAILY_CHAPTERS[effectiveDay] || [], [effectiveDay]);
  const date = todayKey();

  useEffect(() => {
    if (!user) {
      setCompleted(new Set());
      return;
    }
    (async () => {
      const { data, error } = await supabase
        .from("daily_prayers")
        .select("chapter_number")
        .eq("user_id", user.id)
        .eq("prayer_date", date)
        .eq("is_completed", true);
      if (error) {
        console.error(error);
        return;
      }
      setCompleted(new Set((data ?? []).map((r) => r.chapter_number)));
    })();
  }, [user, date]);

  const toggle = async (chapter: number) => {
    if (!user) {
      toast.error("יש להתחבר כדי לשמור סימון");
      return;
    }
    const isOn = completed.has(chapter);
    const next = new Set(completed);
    if (isOn) next.delete(chapter);
    else next.add(chapter);
    setCompleted(next); // optimistic

    setLoading(true);
    if (isOn) {
      const { error } = await supabase
        .from("daily_prayers")
        .delete()
        .eq("user_id", user.id)
        .eq("prayer_date", date)
        .eq("chapter_number", chapter);
      if (error) {
        toast.error("שגיאה");
        setCompleted(completed);
      }
    } else {
      const { error } = await supabase
        .from("daily_prayers")
        .upsert(
          { user_id: user.id, prayer_date: date, chapter_number: chapter, is_completed: true },
          { onConflict: "user_id,prayer_date,chapter_number" }
        );
      if (error) {
        toast.error("שגיאה");
        setCompleted(completed);
      }
    }
    setLoading(false);
  };

  const markAll = async () => {
    if (!user) {
      toast.error("יש להתחבר");
      return;
    }
    setLoading(true);
    const rows = chapters.map((c) => ({
      user_id: user.id,
      prayer_date: date,
      chapter_number: c,
      is_completed: true,
    }));
    const { error } = await supabase
      .from("daily_prayers")
      .upsert(rows, { onConflict: "user_id,prayer_date,chapter_number" });
    if (error) {
      toast.error("שגיאה");
    } else {
      setCompleted(new Set(chapters));
      toast.success("כל הכבוד! סומן הכול 🎉");
    }
    setLoading(false);
  };

  const completedCount = chapters.filter((c) => completed.has(c)).length;
  const progress = chapters.length ? (completedCount / chapters.length) * 100 : 0;

  return (
    <section id="prayers" className="px-4 py-8 max-w-4xl mx-auto scroll-mt-24">
      <Card className="border-primary/30 shadow-gold-lg bg-gradient-to-br from-card via-card to-primary/5">
        <CardHeader className="text-center pb-4">
          <div className="mx-auto w-14 h-14 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold mb-3">
            <BookMarked className="w-7 h-7 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl font-heading text-foreground">
            פרקי תהילים ליום {effectiveDay}
          </CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            סימני את הפרקים שאמרת היום
          </p>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Progress */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm font-semibold text-foreground">
              <span>{completedCount} מתוך {chapters.length} פרקים</span>
              <span className="text-primary">{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          {/* Chapters grid */}
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
            {chapters.map((c, idx) => {
              const isOn = completed.has(c);
              // Special handling for Tehillim 119 (3 days)
              const label =
                c === 119
                  ? effectiveDay === 25
                    ? "קיט א"
                    : effectiveDay === 26
                      ? "קיט ב"
                      : "קיט ג"
                  : toHebrewNumeral(c);
              return (
                <button
                  key={`${c}-${idx}`}
                  onClick={() => toggle(c)}
                  disabled={loading || authLoading || !user}
                  className={cn(
                    "relative aspect-square rounded-lg border-2 font-bold text-base transition-all active:scale-95",
                    isOn
                      ? "bg-primary text-primary-foreground border-primary shadow-gold"
                      : "bg-card text-foreground border-border hover:border-primary hover:bg-primary/5",
                    (!user || authLoading) && "opacity-60 cursor-not-allowed",
                  )}
                  aria-label={`פרק ${label}`}
                  aria-pressed={isOn}
                >
                  {isOn && (
                    <Check className="absolute top-1 left-1 w-3 h-3" strokeWidth={3} />
                  )}
                  {label}
                </button>
              );
            })}
          </div>

          <Button
            onClick={markAll}
            disabled={loading || authLoading || !user || completedCount === chapters.length}
            className="w-full"
            size="lg"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "סמני את הכל כנקרא"}
          </Button>

          {!user && !authLoading && (
            <p className="text-center text-sm text-muted-foreground">
              התחברי כדי לשמור את ההתקדמות שלך
            </p>
          )}
        </CardContent>
      </Card>
    </section>
  );
};

export default DailyPrayers;
