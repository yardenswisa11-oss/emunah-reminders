import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { LogIn, Lock, Loader2, Bell, BellOff, Smartphone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import {
  getNotificationPermission,
  requestNotificationPermission,
  showLocalNotification,
  scheduleRecurringReminders,
  isStandalonePWA,
  isIOS,
  type RecurringReminder,
} from "@/lib/notifications";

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

  const [notifPerm, setNotifPerm] = useState(getNotificationPermission());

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
    const missing = REMINDERS.filter((r) => !enabled.has(r.title));
    if (missing.length === 0) {
      toast({ title: "כל התזכורות כבר פעילות ✨" });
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
      toast({ title: `הופעלו ${missing.length} תזכורות חדשות 🔔` });
    }
    setLoading(false);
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

  // Build .ics events for the user's enabled reminders. Each becomes a daily-recurring event
  // at 8:00 AM local time as a sensible default. Users can edit the time in their calendar.
  const handleDownloadIcs = () => {
    const active = REMINDERS.filter((r) => enabled.has(r.title));
    if (active.length === 0) {
      toast({ title: "אין תזכורות פעילות", description: "הפעילי תזכורות תחילה", variant: "destructive" });
      return;
    }
    // Default first occurrence: tomorrow at 8:00 local time
    const start = new Date();
    start.setDate(start.getDate() + 1);
    start.setHours(8, 0, 0, 0);

    const events: IcsEvent[] = active.map((r, i) => {
      // Stagger different reminders so they don't all fire at once
      const evStart = new Date(start.getTime() + i * 5 * 60_000);
      let rrule = "FREQ=DAILY";
      if (r.category === "weekly") rrule = "FREQ=WEEKLY";
      else if (r.category === "monthly") rrule = "FREQ=MONTHLY";
      else if (r.category === "yearly") rrule = "FREQ=YEARLY";
      return {
        uid: `${r.title}-${user!.id}@lovable`,
        title: `${r.icon} ${r.title}`,
        description: r.description,
        startUtc: evStart,
        durationMinutes: 15,
        rrule,
        alarmMinutesBefore: 10,
      };
    });
    const ics = buildIcs(events);
    downloadIcs("jewish-reminders", ics);
    toast({
      title: "📅 קובץ היומן הורד",
      description: "פתחי את הקובץ כדי להוסיף ליומן Google / Apple / Outlook",
    });
  };

  const handleEnableNotifications = async () => {
    const perm = await requestNotificationPermission();
    setNotifPerm(perm);
    if (perm === "granted") {
      showLocalNotification("✨ התראות הופעלו", "תקבלי תזכורות גם כשהדפדפן ברקע");
      toast({ title: "התראות הדפדפן הופעלו 🔔" });
    } else if (perm === "denied") {
      toast({
        title: "ההתראות נחסמו",
        description: "ניתן להפעיל מחדש בהגדרות הדפדפן",
        variant: "destructive",
      });
    } else if (perm === "unsupported") {
      toast({
        title: "הדפדפן לא תומך בהתראות",
        variant: "destructive",
      });
    }
  };

  return (
    <section className="py-16 px-4 bg-card/50">
      <div className="container max-w-5xl mx-auto">
        <h2 className="text-4xl font-heading font-bold text-center text-secondary mb-2">
          🔔 תזכורות יהודיות
        </h2>
        <p className="text-center text-muted-foreground mb-4">
          בחרי אילו תזכורות תרצי לקבל - תפילות, צומות, חגים ועוד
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
            <div className="text-center mb-6 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={enableAll}
                disabled={loading}
                className="bg-gradient-gold text-secondary font-bold px-6 py-2.5 rounded-lg shadow-gold hover:shadow-gold-lg transition-all duration-300 hover:scale-105 text-sm disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                ✅ הפעילי את כל התזכורות
              </button>
              {enabled.size > 0 && (
                <button
                  onClick={disableAll}
                  disabled={loading}
                  className="border border-border text-secondary font-bold px-6 py-2.5 rounded-lg hover:bg-muted transition text-sm disabled:opacity-60"
                >
                  ✖ כבי הכל
                </button>
              )}
            </div>

            {/* Sync & notifications row */}
            <div className="max-w-3xl mx-auto mb-10 grid sm:grid-cols-2 gap-3">
              <button
                onClick={handleDownloadIcs}
                disabled={enabled.size === 0}
                className="flex items-center justify-center gap-2 border border-primary/40 bg-card text-secondary font-bold px-4 py-3 rounded-lg hover:bg-primary/5 hover:border-primary transition text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <CalendarDays className="w-4 h-4 text-primary" />
                <span>הורידי ליומן Google / Apple</span>
                <Download className="w-4 h-4 text-primary" />
              </button>
              <button
                onClick={handleEnableNotifications}
                disabled={notifPerm === "unsupported" || notifPerm === "denied"}
                className={`flex items-center justify-center gap-2 border font-bold px-4 py-3 rounded-lg transition text-sm disabled:opacity-50 disabled:cursor-not-allowed ${
                  notifPerm === "granted"
                    ? "border-primary bg-primary/10 text-secondary"
                    : "border-primary/40 bg-card text-secondary hover:bg-primary/5 hover:border-primary"
                }`}
              >
                {notifPerm === "granted" ? (
                  <>
                    <Bell className="w-4 h-4 text-primary" />
                    <span>התראות הדפדפן פעילות ✓</span>
                  </>
                ) : notifPerm === "denied" ? (
                  <>
                    <BellOff className="w-4 h-4" />
                    <span>ההתראות נחסמו בדפדפן</span>
                  </>
                ) : notifPerm === "unsupported" ? (
                  <>
                    <BellOff className="w-4 h-4" />
                    <span>הדפדפן לא תומך</span>
                  </>
                ) : (
                  <>
                    <Bell className="w-4 h-4 text-primary" />
                    <span>הפעילי התראות בדפדפן</span>
                  </>
                )}
              </button>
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
                  התזכורות נשמרות בחשבונך ומופיעות גם ביומן למטה 📅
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
