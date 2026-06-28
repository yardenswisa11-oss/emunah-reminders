import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { subscribeUserToPush, isPushSupported } from "@/lib/push";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { shareNative } from "@/lib/share";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Flame, Loader2, Check, Trash2, Sparkles, Share2 } from "lucide-react";
import { HDate, gematriya } from "@hebcal/core";

interface Hilula {
  id: string;
  name: string;
  short: string;
  hebMonth: number; // 1=Nisan..13=AdarII
  hebDay: number;
}

// 1=ניסן 2=אייר 3=סיון 4=תמוז 5=אב 6=אלול 7=תשרי 8=חשון 9=כסלו 10=טבת 11=שבט 12=אדר 13=אדר ב'
const HILULOT: Hilula[] = [
  { id: "moshe-rabbenu", name: "משה רבנו", short: "מנהיג עם ישראל", hebMonth: 12, hebDay: 7 },
  { id: "aharon", name: "אהרן הכהן", short: "כהן גדול, אוהב שלום ורודף שלום", hebMonth: 5, hebDay: 1 },
  { id: "rachel-imenu", name: "רחל אמנו", short: "אם הבנים, מבקשת רחמים", hebMonth: 8, hebDay: 11 },
  { id: "rashbi", name: "רבי שמעון בר יוחאי", short: "בעל הזוהר הקדוש — ל״ג בעומר", hebMonth: 2, hebDay: 18 },
  { id: "rabbi-meir", name: "רבי מאיר בעל הנס", short: "פותח שערים בזמן צרה", hebMonth: 2, hebDay: 14 },
  { id: "ari", name: 'האר״י הקדוש', short: "רבי יצחק לוריא — אבי הקבלה", hebMonth: 5, hebDay: 5 },
  { id: "or-hachaim", name: "אור החיים הקדוש", short: "רבי חיים בן עטר", hebMonth: 4, hebDay: 15 },
  { id: "rebbe-nachman", name: "רבי נחמן מברסלב", short: "תיקון הכללי ושמחה", hebMonth: 7, hebDay: 18 },
  { id: "baal-hatanya", name: "אדמו״ר הזקן — בעל התניא", short: "רבי שניאור זלמן מלאדי", hebMonth: 10, hebDay: 24 },
  { id: "baba-sali", name: "בבא סאלי", short: "רבי ישראל אבוחצירא", hebMonth: 11, hebDay: 4 },
  { id: "elimelech", name: "רבי אלימלך מליז׳ענסק", short: "בעל ה״נועם אלימלך״", hebMonth: 12, hebDay: 21 },
  { id: "baal-shem-tov", name: "הבעל שם טוב", short: "מייסד תנועת החסידות", hebMonth: 3, hebDay: 6 },
];

const HEB_MONTHS_HE: Record<number, string> = {
  1: "ניסן", 2: "אייר", 3: "סיון", 4: "תמוז", 5: "אב", 6: "אלול",
  7: "תשרי", 8: "חשון", 9: "כסלו", 10: "טבת", 11: "שבט", 12: "אדר", 13: "אדר ב׳",
};

const labelHeb = (h: Hilula) => `${gematriya(h.hebDay)} ${HEB_MONTHS_HE[h.hebMonth]}`;
const titleFor = (h: Hilula) => `🕯️ הדלקת נר להילולת ${h.name}`;

// Compute the next Gregorian date for a yearly Hebrew (month, day) starting from today.
const nextOccurrence = (hebMonth: number, hebDay: number): Date => {
  const today = new HDate(new Date());
  let year = today.getFullYear();
  for (let i = 0; i < 3; i++) {
    try {
      const candidate = new HDate(hebDay, hebMonth, year + i);
      const greg = candidate.greg();
      const todayGreg = new Date();
      todayGreg.setHours(0, 0, 0, 0);
      greg.setHours(0, 0, 0, 0);
      if (greg.getTime() >= todayGreg.getTime()) return greg;
    } catch {
      // month may not exist this year (Adar II in non-leap) — try next
    }
  }
  return new Date();
};

const formatGreg = (d: Date) =>
  d.toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric" });

const MiniCandle = () => (
  <span className="relative inline-block w-3 h-5 shrink-0" title="הנר דולק" aria-label="הנר דולק">
    <span
      className="absolute left-1/2 -translate-x-1/2 -top-2 w-2 h-3 rounded-full"
      style={{
        background:
          "radial-gradient(circle at 50% 70%, #fff7c2 0%, #ffd166 40%, #ff8a1f 75%, rgba(255,138,31,0) 100%)",
        filter: "drop-shadow(0 0 6px rgba(255,180,60,0.85))",
        animation: "miniFlameFlicker 1.1s ease-in-out infinite alternate",
      }}
    />
    <span className="absolute inset-x-0 bottom-0 h-4 rounded-sm bg-gradient-to-b from-amber-50 to-amber-200" />
    <style>{`@keyframes miniFlameFlicker {0%{transform:translateX(-50%) scaleY(1);opacity:.9}50%{transform:translateX(-48%) scaleY(.92);opacity:.85}100%{transform:translateX(-52%) scaleY(1.08);opacity:1}}`}</style>
  </span>
);

const HilulotSection = () => {
  const { user } = useAuth();
  const [existing, setExisting] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [candle, setCandle] = useState<Hilula | null>(null);
  const [lit, setLit] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem("lit_candles") || "{}");
    } catch {
      return {};
    }
  });
  const [counts, setCounts] = useState<Record<string, number>>({});

  const persistLit = (next: Record<string, boolean>) => {
    setLit(next);
    try { localStorage.setItem("lit_candles", JSON.stringify(next)); } catch { /* noop */ }
  };

  const loadCounts = async () => {
    const { data } = await supabase
      .from("hilula_lightings")
      .select("hilula_id, count");
    const m: Record<string, number> = {};
    (data || []).forEach((r: any) => { m[r.hilula_id] = Number(r.count) || 0; });
    setCounts(m);
  };

  useEffect(() => { loadCounts(); }, []);

  const lightCandle = async (h: Hilula) => {
    persistLit({ ...lit, [h.id]: true });
    setCandle(h);
    const { data, error } = await supabase.rpc("light_hilula_candle", { _hilula_id: h.id });
    if (!error && typeof data === "number") {
      setCounts((c) => ({ ...c, [h.id]: data }));
    } else if (!error && data != null) {
      setCounts((c) => ({ ...c, [h.id]: Number(data) }));
    }
  };

  const shareCandle = async (h: Hilula) => {
    const url = `${window.location.origin}/#hilulot`;
    const text = `🕯️ הדלקתי נר וירטואלי לעילוי נשמת ${h.name} (${labelHeb(h)}).\nהצטרפו גם אתם בהדלקת נר באפליקציית "באמונה שלמה" 🤍`;
    await shareNative(text, `נר לעילוי נשמת ${h.name}`, url);
  };

  const extinguish = (h: Hilula) => {
    const n = { ...lit };
    delete n[h.id];
    persistLit(n);
    toast({ title: `הנר כובה — ${h.name}` });
  };


  const sorted = useMemo(
    () =>
      [...HILULOT]
        .map((h) => ({ h, next: nextOccurrence(h.hebMonth, h.hebDay) }))
        .sort((a, b) => a.next.getTime() - b.next.getTime()),
    [],
  );

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const titles = HILULOT.map(titleFor);
    const { data } = await supabase
      .from("personal_reminders")
      .select("id, title")
      .eq("user_id", user.id)
      .in("title", titles);
    const map: Record<string, string> = {};
    (data || []).forEach((r: any) => {
      const h = HILULOT.find((x) => titleFor(x) === r.title);
      if (h) map[h.id] = r.id;
    });
    setExisting(map);
    setLoading(false);
  };

  useEffect(() => {
    if (user) load();
    else setExisting({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const ensureNotifs = async () => {
    try {
      if (typeof Notification !== "undefined" && Notification.permission === "default") {
        await Notification.requestPermission();
      }
      if (isPushSupported()) await subscribeUserToPush();
    } catch { /* noop */ }
  };

  const addReminder = async (h: Hilula) => {
    if (!user) {
      toast({ title: "צריך להתחבר כדי להוסיף תזכורת", variant: "destructive" });
      return;
    }
    setBusy(h.id);
    const { data, error } = await supabase
      .from("personal_reminders")
      .insert({
        user_id: user.id,
        title: titleFor(h),
        description: `${h.short} — נהוג להדליק נר לעילוי נשמה ב${labelHeb(h)}`,
        recurrence: "hebrew_yearly",
        remind_time: "18:00",
        hebrew_month: h.hebMonth,
        hebrew_day: h.hebDay,
        is_active: true,
      })
      .select("id")
      .single();
    if (error) {
      toast({ title: "שגיאה בהוספה", description: error.message, variant: "destructive" });
    } else {
      setExisting((m) => ({ ...m, [h.id]: data.id }));
      toast({ title: "תזכורת להדלקת נר נוספה ✨", description: `${h.name} — ${labelHeb(h)}` });
      void ensureNotifs();
    }
    setBusy(null);
  };

  const removeReminder = async (h: Hilula) => {
    if (!user) return;
    const id = existing[h.id];
    if (!id) return;
    setBusy(h.id);
    const { error } = await supabase
      .from("personal_reminders")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (!error) {
      setExisting((m) => {
        const n = { ...m };
        delete n[h.id];
        return n;
      });
      toast({ title: "התזכורת הוסרה" });
    }
    setBusy(null);
  };

  return (
    <section id="hilulot" className="pt-8 pb-12 px-4">
      <div className="container max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
            <Flame className="w-5 h-5 text-navy-deep" strokeWidth={2.5} />
          </div>
          <div>
            <h3 className="text-2xl font-heading font-bold text-foreground">הילולות צדיקים</h3>
            <p className="text-sm text-muted-foreground">
              לפי הסדר הקרוב 🕯️ — לחצי על "הדלקת נר וירטואלי" או הפעילי תזכורת שנתית
            </p>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-6 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin inline" />
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {sorted.map(({ h, next }) => {
              const isSet = !!existing[h.id];
              const isLit = !!lit[h.id];
              return (
                <Card
                  key={h.id}
                  className={`transition-all ${isLit ? "border-amber-400/70 shadow-[0_0_24px_rgba(255,170,60,0.35)]" : isSet ? "border-gold/60 shadow-gold" : "border-border"}`}
                >
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <h4 className="font-heading font-bold text-foreground leading-tight flex-1">{h.name}</h4>
                      {isLit && <MiniCandle />}
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{h.short}</p>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <p className="text-xs text-gold inline-flex items-center gap-1.5">
                        <Flame className="w-3.5 h-3.5" />
                        {labelHeb(h)} · {formatGreg(next)}
                      </p>
                      <span
                        className="text-[11px] inline-flex items-center gap-1 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 px-2 py-0.5"
                        title="סך הנרות שהודלקו"
                      >
                        🕯️ {(counts[h.id] ?? 0).toLocaleString("he-IL")} הדליקו
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 pt-1">
                      {isLit ? (
                        <div className="grid grid-cols-3 gap-1.5">
                          <Button size="sm" variant="secondary" className="gap-1" onClick={() => setCandle(h)}>
                            <Flame className="w-3.5 h-3.5 text-amber-500" />
                            דולק
                          </Button>
                          <Button size="sm" variant="outline" className="gap-1" onClick={() => shareCandle(h)}>
                            <Share2 className="w-3.5 h-3.5" />
                            שיתוף
                          </Button>
                          <Button size="sm" variant="outline" className="gap-1" onClick={() => extinguish(h)}>
                            כיבוי
                          </Button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-1.5">
                          <Button
                            size="sm"
                            variant="secondary"
                            className="col-span-2 gap-1"
                            onClick={() => lightCandle(h)}
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            הדליקי נר וירטואלי
                          </Button>
                          <Button size="sm" variant="outline" className="gap-1" onClick={() => shareCandle(h)}>
                            <Share2 className="w-3.5 h-3.5" />
                            שיתוף
                          </Button>
                        </div>
                      )}
                      {user ? (
                        isSet ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full gap-1"
                            disabled={busy === h.id}
                            onClick={() => removeReminder(h)}
                          >
                            {busy === h.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <>
                                <Check className="w-3.5 h-3.5 text-gold" />
                                תזכורת מופעלת
                                <Trash2 className="w-3.5 h-3.5 mr-auto opacity-70" />
                              </>
                            )}
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            className="w-full gap-1"
                            disabled={busy === h.id}
                            onClick={() => addReminder(h)}
                          >
                            {busy === h.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <>
                                <Flame className="w-3.5 h-3.5" />
                                תזכורת שנתית להדלקת נר
                              </>
                            )}
                          </Button>
                        )
                      ) : (
                        <p className="text-xs text-muted-foreground italic text-center">
                          התחברי כדי להפעיל תזכורת שנתית
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={!!candle} onOpenChange={(o) => !o && setCandle(null)}>
        <DialogContent dir="rtl" className="max-w-sm bg-gradient-to-b from-navy-deep to-background border-gold/40">
          <DialogHeader>
            <DialogTitle className="text-center text-gold">
              נר לעילוי נשמת {candle?.name}
            </DialogTitle>
            <DialogDescription className="text-center">
              {candle ? labelHeb(candle) : ""} · יהי רצון שתעלה נשמתו לגנזי מרומים 🕯️
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center justify-center py-6">
            <div className="relative w-20 h-44">
              <div
                className="absolute left-1/2 -translate-x-1/2 top-0 w-6 h-10"
                style={{
                  filter: "drop-shadow(0 0 14px rgba(255,180,60,0.85))",
                }}
              >
                <div
                  className="absolute left-1/2 -translate-x-1/2 top-0 w-5 h-9 rounded-full"
                  style={{
                    background:
                      "radial-gradient(circle at 50% 70%, #fff7c2 0%, #ffd166 40%, #ff8a1f 70%, rgba(255,138,31,0) 100%)",
                    animation: "flameFlicker 1.2s ease-in-out infinite alternate",
                  }}
                />
                <div className="absolute left-1/2 -translate-x-1/2 top-9 w-[2px] h-2 bg-amber-900" />
              </div>
              <div
                className="absolute left-1/2 -translate-x-1/2 top-12 w-10 h-32 rounded-md"
                style={{
                  background:
                    "linear-gradient(180deg, #fff7e6 0%, #f6e7c4 60%, #d9bf86 100%)",
                  boxShadow: "inset -4px 0 8px rgba(0,0,0,0.15), inset 4px 0 8px rgba(255,255,255,0.5)",
                }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-4 text-center px-2">
              "נר ה' נשמת אדם" — נר זה דולק עכשיו לזכרו
            </p>
          </div>
          <style>{`
            @keyframes flameFlicker {
              0% { transform: scaleY(1) translateX(-50%); opacity: 0.92; }
              25% { transform: scaleY(1.06) translateX(-52%); opacity: 1; }
              50% { transform: scaleY(0.95) translateX(-48%); opacity: 0.88; }
              100% { transform: scaleY(1.08) translateX(-50%); opacity: 1; }
            }
          `}</style>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default HilulotSection;
