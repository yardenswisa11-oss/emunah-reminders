import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { LogIn, Lock, Loader2, Sparkles, Bell, BellOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useBrowserReminders } from "@/hooks/useBrowserReminders";

interface Reminder {
  title: string;
  description: string;
  icon: string;
  category: "daily" | "weekly" | "monthly" | "yearly";
}

const REMINDERS: Reminder[] = [
  // יומי
  { title: "קריאת שמע בזמן", description: "תזכורת לקריאת שמע של שחרית לפני סוף זמנה (מגן אברהם / גר\"א)", icon: "🌅", category: "daily" },
  { title: "תפילת מנחה", description: "תזכורת לתפילת מנחה לפני השקיעה", icon: "🌤️", category: "daily" },
  { title: "תפילת ערבית", description: "תזכורת לתפילת ערבית אחרי צאת הכוכבים", icon: "🌙", category: "daily" },
  { title: "תיקון חצות", description: "תזכורת לאמירת תיקון חצות בחצות הלילה", icon: "🕛", category: "daily" },
  { title: "ברכת המזון", description: "תזכורת לברך ברכת המזון בכוונה אחרי סעודה עם לחם", icon: "🍞", category: "daily" },

  // שבועי
  { title: "הדלקת נרות שבת", description: "תזכורת להדלקת נרות 18-40 דקות לפני השקיעה בערב שבת", icon: "🕯️", category: "weekly" },
  { title: "פרשת השבוע", description: "תזכורת לקריאת שניים מקרא ואחד תרגום לפני שבת", icon: "📜", category: "weekly" },
  { title: "הבדלה", description: "תזכורת להבדלה במוצאי שבת אחרי צאת הכוכבים", icon: "🍷", category: "weekly" },
  { title: "סעודה שלישית", description: "תזכורת לסעודה שלישית בשבת אחר הצהריים", icon: "🥖", category: "weekly" },

  // חודשי
  { title: "ברכת הלבנה", description: "תזכורת לברכת הלבנה בין ג' לט\"ו בכל חודש עברי, במוצאי שבת", icon: "🌕", category: "monthly" },
  { title: "יום כיפור קטן", description: "תזכורת לתפילת יום כיפור קטן בערב ראש חודש", icon: "📖", category: "monthly" },
  { title: "ראש חודש", description: "תזכורת לתפילת מוסף והלל בראש חודש", icon: "🌑", category: "monthly" },

  // שנתי - צומות
  { title: "צום גדליה", description: "ג' בתשרי - תזכורת יום לפני הצום", icon: "⚡", category: "yearly" },
  { title: "צום עשרה בטבת", description: "י' בטבת - תזכורת לצום על חורבן ירושלים", icon: "⚡", category: "yearly" },
  { title: "תענית אסתר", description: "י\"ג באדר - תזכורת לצום לפני פורים", icon: "⚡", category: "yearly" },
  { title: "צום י\"ז בתמוז", description: "תזכורת לתחילת ימי בין המצרים", icon: "⚡", category: "yearly" },
  { title: "צום תשעה באב", description: "תזכורת להכנות לצום ולסעודה מפסקת", icon: "⚡", category: "yearly" },

  // שנתי - חגים ומועדים
  { title: "סליחות", description: "תזכורת לתקופת הסליחות לפני ראש השנה (ספרדים מר\"ח אלול, אשכנזים ממוצ\"ש לפני ר\"ה)", icon: "📯", category: "yearly" },
  { title: "כפרות", description: "תזכורת לכפרות בערב יום כיפור", icon: "🐓", category: "yearly" },
  { title: "ארבעת המינים", description: "תזכורת להכין לולב, אתרוג, הדס וערבה לפני סוכות", icon: "🌿", category: "yearly" },
  { title: "הושענא רבה", description: "תזכורת לתיקון ליל הושענא רבה ואמירת תהילים", icon: "🌿", category: "yearly" },
  { title: "חנוכה - הדלקת נרות", description: "תזכורת להדלקת נרות חנוכה בזמן - בשקיעה או בצאת הכוכבים", icon: "🕎", category: "yearly" },
  { title: "משלוח מנות ומתנות לאביונים", description: "תזכורת למצוות פורים", icon: "🎭", category: "yearly" },
  { title: "בדיקת חמץ", description: "תזכורת לבדיקת חמץ בליל י\"ד בניסן", icon: "🔍", category: "yearly" },
  { title: "ספירת העומר", description: "תזכורת יומית לספירת העומר בין פסח לשבועות", icon: "✨", category: "yearly" },
  { title: "תיקון ליל שבועות", description: "תזכורת ללימוד כל הלילה בליל שבועות", icon: "📚", category: "yearly" },
  { title: "משיב הרוח / טל", description: "תזכורת להתחלת אמירת 'משיב הרוח ומוריד הגשם' בשמיני עצרת ו'מוריד הטל' בפסח", icon: "🌧️", category: "yearly" },
  { title: "ותן טל ומטר", description: "תזכורת להתחיל לומר 'ותן טל ומטר' בז' במרחשוון (בארץ ישראל)", icon: "💧", category: "yearly" },
];

const CATEGORY_INFO: Record<string, { label: string; icon: string }> = {
  daily: { label: "יומי", icon: "☀️" },
  weekly: { label: "שבועי", icon: "📅" },
  monthly: { label: "חודשי", icon: "🌙" },
  yearly: { label: "שנתי - חגים וצומות", icon: "🗓️" },
};

const CATEGORY_ORDER: Array<"daily" | "weekly" | "monthly" | "yearly"> = ["daily", "weekly", "monthly", "yearly"];

const RemindersSection = () => {
  const { user, loading: authLoading } = useAuth();
  const [enabled, setEnabled] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [busyTitle, setBusyTitle] = useState<string | null>(null);
  const { permission, requestPermission } = useBrowserReminders();

  // Load existing reminders for this user
  useEffect(() => {
    if (!user) {
      setEnabled(new Set());
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("reminders")
        .select("title")
        .eq("user_id", user.id);
      if (cancelled) return;
      if (error) {
        toast({ title: "שגיאה בטעינת תזכורות", description: error.message, variant: "destructive" });
      } else if (data) {
        setEnabled(new Set(data.map((r) => r.title)));
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const toggle = async (reminder: Reminder) => {
    if (!user || busyTitle) return;
    const isOn = enabled.has(reminder.title);
    setBusyTitle(reminder.title);

    // Optimistic update
    setEnabled((prev) => {
      const next = new Set(prev);
      if (isOn) next.delete(reminder.title);
      else next.add(reminder.title);
      return next;
    });

    if (isOn) {
      const { error } = await supabase
        .from("reminders")
        .delete()
        .eq("user_id", user.id)
        .eq("title", reminder.title);
      if (error) {
        toast({ title: "לא ניתן להסיר תזכורת", description: error.message, variant: "destructive" });
        setEnabled((prev) => new Set(prev).add(reminder.title));
      }
    } else {
      const { error } = await supabase.from("reminders").insert({
        user_id: user.id,
        title: reminder.title,
        description: reminder.description,
        remind_at: new Date().toISOString(),
      });
      if (error) {
        toast({ title: "לא ניתן לשמור תזכורת", description: error.message, variant: "destructive" });
        setEnabled((prev) => {
          const next = new Set(prev);
          next.delete(reminder.title);
          return next;
        });
      }
    }
    setBusyTitle(null);
  };

  const enableAll = async () => {
    if (!user || loading) return;
    setLoading(true);

    // Step 1: ask for browser permission (must run inside this user click)
    let perm: NotificationPermission | "unsupported" = permission;
    if (perm === "default") {
      perm = await requestPermission();
    }

    if (perm !== "granted") {
      setLoading(false);
      if (perm === "denied") {
        toast({
          title: "ההתראות חסומות",
          description: "פתחי הגדרות הדפדפן ואפשרי התראות לאתר הזה",
          variant: "destructive",
        });
      } else if (perm === "unsupported") {
        toast({
          title: "הדפדפן לא תומך בהתראות",
          description: "נסי בדפדפן אחר (Chrome / Safari עדכני)",
          variant: "destructive",
        });
      }
      return;
    }

    // Step 2: send an immediate test notification so the user SEES it works
    try {
      new Notification("🔔 התזכורות פעילות!", {
        body: "מעכשיו תקבלי תזכורות לתפילות, חגים וצומות בזמן הנכון ✨",
        icon: "/favicon.ico",
      });
    } catch {}

    // Step 3: enable all reminders in the DB
    const missing = REMINDERS.filter((r) => !enabled.has(r.title));
    if (missing.length === 0) {
      toast({ title: "כל התזכורות כבר פעילות ✨ — שלחנו לך התראת בדיקה" });
      setLoading(false);
      return;
    }
    const rows = missing.map((r) => ({
      user_id: user.id,
      title: r.title,
      description: r.description,
      remind_at: new Date().toISOString(),
    }));
    const { error } = await supabase.from("reminders").insert(rows);
    if (error) {
      toast({ title: "שגיאה בהפעלת התזכורות", description: error.message, variant: "destructive" });
    } else {
      setEnabled(new Set(REMINDERS.map((r) => r.title)));
      toast({ title: `🎉 הופעלו ${missing.length} תזכורות — בדקי שקיבלת התראה!` });
    }
    setLoading(false);
  };

  const sendTestNotification = async () => {
    let perm: NotificationPermission | "unsupported" = permission;
    if (perm === "default") perm = await requestPermission();
    if (perm !== "granted") {
      toast({
        title: "ההתראות לא מאופשרות",
        description: "לחצי קודם על 'הפעילי תזכורות' ואשרי את הבקשה",
        variant: "destructive",
      });
      return;
    }
    try {
      new Notification("🔔 בדיקת התראה", {
        body: "מעולה! ההתראות עובדות. ככה תקבלי תזכורות בזמן 💫",
        icon: "/favicon.ico",
      });
      toast({ title: "נשלחה התראת בדיקה ✨" });
    } catch {
      toast({ title: "שליחת ההתראה נכשלה", variant: "destructive" });
    }
  };

  const disableAll = async () => {
    if (!user || loading) return;
    setLoading(true);
    const { error } = await supabase.from("reminders").delete().eq("user_id", user.id);
    if (error) {
      toast({ title: "שגיאה בכיבוי", description: error.message, variant: "destructive" });
    } else {
      setEnabled(new Set());
      toast({ title: "כל התזכורות כובו" });
    }
    setLoading(false);
  };

  return (
    <section className="py-16 px-4 bg-card/50">
      <div className="container max-w-5xl mx-auto">
        <div className="text-center mb-3">
          <span className="inline-block text-xs font-bold tracking-wider uppercase text-primary bg-primary/10 px-3 py-1 rounded-full mb-3">
            ✨ הלב של האפליקציה
          </span>
        </div>
        <h2 className="text-4xl font-heading font-bold text-center text-secondary mb-2">
          🔔 תזכורות יהודיות
        </h2>
        <p className="text-center text-muted-foreground mb-4 max-w-2xl mx-auto">
          לחיצה אחת מפעילה את כל התזכורות החשובות — תפילות, צומות, חגים, הדלקת נרות ועוד.
          ההתראות מגיעות בזמן הנכון, אוטומטית.
        </p>

        {authLoading ? (
          <Card className="max-w-xl mx-auto border-primary/20">
            <CardContent className="p-8 text-center text-muted-foreground">
              <Loader2 className="w-6 h-6 mx-auto animate-spin mb-2" />
              טוען...
            </CardContent>
          </Card>
        ) : !user ? (
          <Card className="max-w-xl mx-auto border-primary/40 shadow-gold-lg bg-gradient-to-b from-card to-primary/5">
            <CardContent className="p-8 text-center">
              <Lock className="w-12 h-12 mx-auto mb-4 text-primary" />
              <h3 className="text-2xl font-heading font-bold text-secondary mb-3">
                התראות אישיות זמינות רק למשתמשות רשומות
              </h3>
              <p className="text-muted-foreground mb-6">
                כדי לקבל תזכורות אישיות לתפילות, צומות וחגים - יש להירשם תחילה. ההרשמה מהירה וללא סיסמה ✨
              </p>
              <Link to="/auth">
                <button className="inline-flex items-center gap-2 bg-gradient-gold text-secondary font-bold px-8 py-4 rounded-lg text-lg shadow-gold-lg hover:shadow-gold transition-all duration-300 hover:scale-105">
                  <LogIn className="w-5 h-5" />
                  כניסה / הרשמה
                </button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="max-w-2xl mx-auto mb-6">
              <button
                onClick={enableAll}
                disabled={loading}
                className="w-full bg-gradient-gold text-secondary font-bold px-6 py-5 rounded-2xl shadow-gold-lg hover:shadow-divine transition-all duration-300 hover:scale-[1.02] text-lg disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-3"
              >
                {loading ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <Bell className="w-6 h-6" />
                )}
                הפעילי את כל התזכורות בלחיצה אחת
              </button>
              {enabled.size > 0 && (
                <div className="text-center mt-3">
                  <button
                    onClick={disableAll}
                    disabled={loading}
                    className="text-xs text-muted-foreground hover:text-destructive transition underline disabled:opacity-60"
                  >
                    כבי את כל התזכורות
                  </button>
                </div>
              )}
            </div>

            <div className="max-w-2xl mx-auto mb-10 rounded-lg border border-primary/30 bg-primary/5 px-4 py-4 text-center text-sm text-secondary leading-relaxed">
              {permission === "granted" ? (
                <div className="flex items-center justify-center gap-2 text-primary font-bold">
                  <Bell className="w-4 h-4" />
                  התראות הדפדפן פעילות — תקבלי תזכורת בזמנים המתאימים כשהאתר פתוח
                </div>
              ) : permission === "denied" ? (
                <div className="text-right space-y-3">
                  <div className="flex items-center justify-center gap-2 text-destructive font-bold">
                    <BellOff className="w-4 h-4" />
                    ההתראות חסומות בדפדפן
                  </div>
                  <div className="bg-primary/10 rounded-md p-3 text-xs leading-relaxed border border-primary/30">
                    <p className="font-bold mb-2 text-secondary">📱 הדרך הכי פשוטה במובייל:</p>
                    <p className="mb-2">
                      <strong>התקיני את האתר כאפליקציה</strong> (לחיצה אחת!) — ככה תקבלי התראות בלי שום הגדרות מסובכות:
                    </p>
                    <p className="mb-1">🍎 <strong>אייפון:</strong> פתחי ב-Safari ← כפתור שיתוף ⬆️ ← "הוסף למסך הבית".</p>
                    <p>🤖 <strong>אנדרואיד:</strong> תפריט ⋮ של Chrome ← "התקן אפליקציה" / "הוסף למסך הבית".</p>
                  </div>
                  <details className="bg-card/60 rounded-md p-3 text-xs border border-border">
                    <summary className="font-bold text-secondary cursor-pointer">או — להפעיל ידנית בהגדרות הדפדפן</summary>
                    <div className="mt-2 space-y-1">
                      <p>🔒 <strong>מחשב (Chrome/Edge):</strong> סמל המנעול 🔒 בכתובת ← "הגדרות אתר" ← "התראות" ← "אפשר".</p>
                      <p>🤖 <strong>אנדרואיד:</strong> תפריט ⋮ ← "מידע על האתר" ← "הרשאות" ← "התראות" ← "אפשר".</p>
                      <p>🍎 <strong>אייפון:</strong> הגדרות iOS ← Safari ← מתקדם ← אתרים ← התראות.</p>
                    </div>
                  </details>
                  <button
                    onClick={() => window.location.reload()}
                    className="text-xs underline text-primary hover:text-primary/80"
                  >
                    אחרי שאפשרת — לחצי כאן לרענון
                  </button>
                </div>
              ) : permission === "unsupported" ? (
                <div className="space-y-2">
                  <p className="text-muted-foreground">הדפדפן לא תומך בהתראות ישירות.</p>
                  <p className="text-xs text-secondary">
                    💡 <strong>פתרון:</strong> התקיני את האתר כאפליקציה במסך הבית (כפתור שיתוף ⬆️ ← "הוסף למסך הבית") — ככה תקבלי התראות.
                  </p>
                </div>
              ) : (
                <>
                  <p className="mb-3">
                    <Sparkles className="w-4 h-4 inline-block ml-1 text-primary" />
                    כדי לקבל תזכורות בזמן אמת, אפשרי התראות בדפדפן (בקשה חד-פעמית)
                  </p>
                  <button
                    onClick={requestPermission}
                    className="inline-flex items-center gap-2 bg-gradient-gold text-secondary font-bold px-5 py-2 rounded-lg shadow-gold hover:shadow-gold-lg transition text-sm"
                  >
                    <Bell className="w-4 h-4" />
                    🔔 הפעלי התראות בדפדפן
                  </button>
                </>
              )}
            </div>

            {CATEGORY_ORDER.map((catKey) => {
              const catInfo = CATEGORY_INFO[catKey];
              const items = REMINDERS.filter((r) => r.category === catKey);
              return (
                <div key={catKey} className="mb-10">
                  <h3 className="text-2xl font-heading font-bold text-secondary mb-4 flex items-center gap-2">
                    <span>{catInfo.icon}</span> {catInfo.label}
                  </h3>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {items.map((reminder) => {
                      const isOn = enabled.has(reminder.title);
                      const isBusy = busyTitle === reminder.title;
                      return (
                        <Card
                          key={reminder.title}
                          onClick={() => toggle(reminder)}
                          aria-disabled={isBusy}
                          className={`cursor-pointer transition-all duration-300 hover:-translate-y-0.5 ${
                            isOn
                              ? "border-primary shadow-gold bg-card"
                              : "border-border bg-card hover:border-primary/30"
                          } ${isBusy ? "opacity-70 pointer-events-none" : ""}`}
                        >
                          <CardContent className="p-4 flex items-start gap-3">
                            <span className="text-2xl mt-0.5">{reminder.icon}</span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <h4 className="font-heading font-bold text-secondary text-sm truncate">
                                  {reminder.title}
                                </h4>
                                <div
                                  className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center text-xs transition-all ${
                                    isOn
                                      ? "bg-gradient-gold text-secondary"
                                      : "border-2 border-border"
                                  }`}
                                >
                                  {isBusy ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    isOn && "✓"
                                  )}
                                </div>
                              </div>
                              <p className="text-xs text-muted-foreground leading-relaxed">
                                {reminder.description}
                              </p>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {enabled.size > 0 && (
              <div className="text-center mt-6">
                <p className="text-primary font-bold text-lg mb-2">
                  ✅ נשמרו {enabled.size} תזכורות פעילות
                </p>
                <p className="text-sm text-muted-foreground">
                  התזכורות נשמרות בחשבונך וההתראות יישלחו לטלפון 📱
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default RemindersSection;
