import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { subscribeUserToPush, isPushSupported } from "@/lib/push";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Flame, Loader2, Check, Trash2 } from "lucide-react";

interface Hilula {
  id: string;          // slug
  name: string;        // צדיק
  short: string;       // תיאור קצר
  hebMonth: number;    // 1=Nisan..13=AdarII
  hebDay: number;
  label: string;       // תאריך עברי לתצוגה
}

// רשימת הילולות מרכזיות. ערכי החודש לפי @hebcal:
// 1=ניסן 2=אייר 3=סיון 4=תמוז 5=אב 6=אלול 7=תשרי 8=חשון 9=כסלו 10=טבת 11=שבט 12=אדר 13=אדר ב'
const HILULOT: Hilula[] = [
  { id: "moshe-rabbenu", name: "משה רבנו", short: "מנהיג עם ישראל", hebMonth: 12, hebDay: 7, label: "ז׳ אדר" },
  { id: "aharon", name: "אהרן הכהן", short: "כהן גדול, אוהב שלום ורודף שלום", hebMonth: 5, hebDay: 1, label: "א׳ אב" },
  { id: "rachel-imenu", name: "רחל אמנו", short: "אם הבנים, מבקשת רחמים", hebMonth: 8, hebDay: 11, label: "י״א חשון" },
  { id: "rashbi", name: "רבי שמעון בר יוחאי", short: "בעל הזוהר הקדוש — ל״ג בעומר", hebMonth: 2, hebDay: 18, label: "י״ח אייר (ל״ג בעומר)" },
  { id: "rabbi-meir", name: "רבי מאיר בעל הנס", short: "פותח שערים בזמן צרה", hebMonth: 2, hebDay: 14, label: "י״ד אייר (פסח שני)" },
  { id: "ari", name: 'האר״י הקדוש', short: "רבי יצחק לוריא — אבי הקבלה", hebMonth: 5, hebDay: 5, label: "ה׳ אב" },
  { id: "or-hachaim", name: 'אור החיים הקדוש', short: "רבי חיים בן עטר", hebMonth: 4, hebDay: 15, label: "ט״ו תמוז" },
  { id: "rebbe-nachman", name: "רבי נחמן מברסלב", short: "תיקון הכללי ושמחה", hebMonth: 7, hebDay: 18, label: "י״ח תשרי" },
  { id: "baal-hatanya", name: "אדמו״ר הזקן — בעל התניא", short: "רבי שניאור זלמן מלאדי", hebMonth: 10, hebDay: 24, label: "כ״ד טבת" },
  { id: "baba-sali", name: "בבא סאלי", short: "רבי ישראל אבוחצירא", hebMonth: 11, hebDay: 4, label: "ד׳ שבט" },
  { id: "elimelech", name: "רבי אלימלך מליז׳ענסק", short: "בעל ה״נועם אלימלך״", hebMonth: 12, hebDay: 21, label: "כ״א אדר" },
  { id: "baal-shem-tov", name: "הבעל שם טוב", short: "מייסד תנועת החסידות", hebMonth: 3, hebDay: 6, label: "ו׳ סיון (חג השבועות)" },
];

const titleFor = (h: Hilula) => `🕯️ הדלקת נר להילולת ${h.name}`;

const HilulotSection = () => {
  const { user } = useAuth();
  const [existing, setExisting] = useState<Record<string, string>>({}); // slug-key -> reminder id
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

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
        description: `${h.short} — נהוג להדליק נר לעילוי נשמה ב${h.label}`,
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
      toast({ title: "תזכורת להדלקת נר נוספה ✨", description: `${h.name} — ${h.label}` });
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
              לחצי על "תזכורת להדלקת נר" — ונשלח לך התראה בערב ההילולה בכל שנה 🕯️
            </p>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-6 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin inline" />
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {HILULOT.map((h) => {
              const isSet = !!existing[h.id];
              return (
                <Card
                  key={h.id}
                  className={`transition-all ${isSet ? "border-gold/60 shadow-gold" : "border-border"}`}
                >
                  <CardContent className="p-4 space-y-2">
                    <h4 className="font-heading font-bold text-foreground leading-tight">{h.name}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{h.short}</p>
                    <p className="text-xs text-gold inline-flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5" />
                      {h.label}
                    </p>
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
                              תזכורת להדלקת נר
                            </>
                          )}
                        </Button>
                      )
                    ) : (
                      <p className="text-xs text-muted-foreground italic">
                        התחברי כדי להפעיל תזכורת
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default HilulotSection;
