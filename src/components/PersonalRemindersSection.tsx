import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { subscribeUserToPush, isPushSupported } from "@/lib/push";
import { HDate, gematriya } from "@hebcal/core";
import { getPublicAppUrl } from "@/lib/share";
import {
  Bell,
  Plus,
  Trash2,
  Loader2,
  Share2,
  Pencil,
  X,
  Calendar as CalendarIcon,
  Sparkles,
  Cake,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

type Recurrence = "once" | "daily" | "weekly" | "monthly" | "hebrew_yearly";

interface PersonalReminder {
  id: string;
  title: string;
  description: string | null;
  recurrence: Recurrence;
  remind_time: string;
  remind_date: string | null;
  weekday: number | null;
  day_of_month: number | null;
  hebrew_month: number | null;
  hebrew_day: number | null;
  is_active: boolean;
}

const WEEKDAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];

const HEB_MONTHS: { value: number; label: string }[] = [
  { value: 7, label: "תשרי" },
  { value: 8, label: "חשון" },
  { value: 9, label: "כסלו" },
  { value: 10, label: "טבת" },
  { value: 11, label: "שבט" },
  { value: 12, label: "אדר" },
  { value: 13, label: "אדר ב׳" },
  { value: 1, label: "ניסן" },
  { value: 2, label: "אייר" },
  { value: 3, label: "סיון" },
  { value: 4, label: "תמוז" },
  { value: 5, label: "אב" },
  { value: 6, label: "אלול" },
];
const hebMonthLabel = (m: number) => HEB_MONTHS.find((x) => x.value === m)?.label ?? "";

const hebrewDateLabel = (month: number, day: number) =>
  `${gematriya(day)} ${hebMonthLabel(month)}`;

const formatSchedule = (r: PersonalReminder) => {
  const t = r.remind_time;
  switch (r.recurrence) {
    case "once":
      return r.remind_date
        ? `${new Date(r.remind_date).toLocaleDateString("he-IL")} בשעה ${t}`
        : `בשעה ${t}`;
    case "daily":
      return `כל יום בשעה ${t}`;
    case "weekly":
      return `כל יום ${WEEKDAYS[r.weekday ?? 0]} בשעה ${t}`;
    case "monthly":
      return `כל ${r.day_of_month ?? 1} בחודש בשעה ${t}`;
    case "hebrew_yearly":
      return r.hebrew_month && r.hebrew_day
        ? `כל שנה ב־${hebrewDateLabel(r.hebrew_month, r.hebrew_day)} בשעה ${t}`
        : `שנתי עברי בשעה ${t}`;
  }
};


const emptyForm = (): Omit<PersonalReminder, "id" | "is_active"> => ({
  title: "",
  description: "",
  recurrence: "daily",
  remind_time: "08:00",
  remind_date: new Date().toISOString().slice(0, 10),
  weekday: 0,
  day_of_month: 1,
  hebrew_month: 7,
  hebrew_day: 1,
});

// Convert a Gregorian YYYY-MM-DD to a Hebrew {month, day}
const gregToHebrew = (iso: string): { month: number; day: number } | null => {
  try {
    const [y, m, d] = iso.split("-").map(Number);
    if (!y || !m || !d) return null;
    const h = new HDate(new Date(y, m - 1, d));
    return { month: h.getMonth(), day: h.getDate() };
  } catch {
    return null;
  }
};

const MONTHS_HE = ["ינואר","פברואר","מרץ","אפריל","מאי","יוני","יולי","אוגוסט","ספטמבר","אוקטובר","נובמבר","דצמבר"];

const GregorianPicker = ({ value, onChange }: { value: string | null; onChange: (iso: string) => void }) => {
  const today = new Date();
  const cur = value ? value.split("-").map(Number) : [today.getFullYear(), today.getMonth() + 1, today.getDate()];
  const [y, m, d] = cur;
  const years: number[] = [];
  for (let yr = today.getFullYear(); yr >= 1925; yr--) years.push(yr);
  const daysInMonth = new Date(y, m, 0).getDate();
  const emit = (ny: number, nm: number, nd: number) => {
    const dim = new Date(ny, nm, 0).getDate();
    const safeD = Math.min(nd, dim);
    const iso = `${ny}-${String(nm).padStart(2, "0")}-${String(safeD).padStart(2, "0")}`;
    onChange(iso);
  };
  return (
    <div className="grid grid-cols-3 gap-2">
      <Select value={String(d)} onValueChange={(v) => emit(y, m, Number(v))}>
        <SelectTrigger><SelectValue placeholder="יום" /></SelectTrigger>
        <SelectContent className="max-h-64">
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((n) => (
            <SelectItem key={n} value={String(n)}>{n}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={String(m)} onValueChange={(v) => emit(y, Number(v), d)}>
        <SelectTrigger><SelectValue placeholder="חודש" /></SelectTrigger>
        <SelectContent className="max-h-64">
          {MONTHS_HE.map((name, i) => (
            <SelectItem key={i} value={String(i + 1)}>{name}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={String(y)} onValueChange={(v) => emit(Number(v), m, d)}>
        <SelectTrigger><SelectValue placeholder="שנה" /></SelectTrigger>
        <SelectContent className="max-h-64">
          {years.map((yr) => (
            <SelectItem key={yr} value={String(yr)}>{yr}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};



const PersonalRemindersSection = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<PersonalReminder[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | "unsupported">(
    typeof Notification === "undefined" ? "unsupported" : Notification.permission,
  );

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("personal_reminders")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (error) {
      toast({ title: "שגיאה בטעינת תזכורות אישיות", description: error.message, variant: "destructive" });
    } else {
      setItems((data ?? []) as PersonalReminder[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user) load();
    else setItems([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!user) return null;

  const openNew = () => {
    setEditingId(null);
    setForm(emptyForm());
    setOpen(true);
  };

  const openEdit = (r: PersonalReminder) => {
    setEditingId(r.id);
    setForm({
      title: r.title,
      description: r.description ?? "",
      recurrence: r.recurrence,
      remind_time: r.remind_time,
      remind_date: r.remind_date ?? new Date().toISOString().slice(0, 10),
      weekday: r.weekday ?? 0,
      day_of_month: r.day_of_month ?? 1,
      hebrew_month: r.hebrew_month ?? 7,
      hebrew_day: r.hebrew_day ?? 1,
    });
    setOpen(true);
  };


  const save = async () => {
    if (!user) return;
    if (!form.title.trim()) {
      toast({ title: "צריך לתת לתזכורת כותרת", variant: "destructive" });
      return;
    }
    setSaving(true);
    const payload = {
      user_id: user.id,
      title: form.title.trim().slice(0, 200),
      description: form.description?.trim().slice(0, 1000) || null,
      recurrence: form.recurrence,
      remind_time: form.remind_time,
      remind_date: form.recurrence === "once" ? form.remind_date : null,
      weekday: form.recurrence === "weekly" ? form.weekday : null,
      day_of_month: form.recurrence === "monthly" ? form.day_of_month : null,
      hebrew_month: form.recurrence === "hebrew_yearly" ? form.hebrew_month : null,
      hebrew_day: form.recurrence === "hebrew_yearly" ? form.hebrew_day : null,
      is_active: true,
    };
    let error;
    if (editingId) {
      ({ error } = await supabase
        .from("personal_reminders")
        .update(payload)
        .eq("id", editingId)
        .eq("user_id", user.id));
    } else {
      ({ error } = await supabase.from("personal_reminders").insert(payload));
    }
    if (error) {
      toast({ title: "שגיאה בשמירה", description: error.message, variant: "destructive" });
    } else {
      toast({ title: editingId ? "התזכורת עודכנה ✨" : "התזכורת נוספה ✨" });
      setOpen(false);
      load();
      // Ensure notifications are enabled so the reminder actually fires
      void ensureNotificationsEnabled();
    }
    setSaving(false);
  };

  const ensureNotificationsEnabled = async () => {
    try {
      if (typeof Notification === "undefined") return;
      let perm: NotificationPermission = Notification.permission;
      if (perm === "default") {
        perm = await Notification.requestPermission();
      }
      setNotifPerm(perm);
      if (perm !== "granted") {
        toast({
          title: "כדי שתקבלי את התזכורת — צריך לאשר התראות",
          description: "אפשרי התראות בהגדרות הדפדפן ושמרי שוב",
          variant: "destructive",
        });
        return;
      }
      if (isPushSupported()) {
        await subscribeUserToPush();
      }
    } catch (e) {
      console.warn("notifications setup failed", e);
    }
  };

  const remove = async (id: string) => {
    if (!user) return;
    if (!confirm("למחוק את התזכורת?")) return;
    const { error } = await supabase.from("personal_reminders").delete().eq("id", id).eq("user_id", user.id);
    if (error) {
      toast({ title: "שגיאה במחיקה", description: error.message, variant: "destructive" });
    } else {
      setItems((prev) => prev.filter((p) => p.id !== id));
    }
  };

  const toggleActive = async (r: PersonalReminder) => {
    const { error } = await supabase
      .from("personal_reminders")
      .update({ is_active: !r.is_active })
      .eq("id", r.id)
      .eq("user_id", user.id);
    if (!error) setItems((prev) => prev.map((p) => (p.id === r.id ? { ...p, is_active: !r.is_active } : p)));
  };

  const shareToWhatsApp = (r: PersonalReminder) => {
    const lines = [
      `🔔 תזכורת מבאמונה שלמה`,
      ``,
      `*${r.title}*`,
      r.description ? r.description : "",
      ``,
      `🕒 ${formatSchedule(r)}`,
      ``,
      `רוצה לקבל תזכורות יומיות לתפילות, חגים, ראש חודש ועוד?`,
      `הצטרפי לאפליקציית התזכורות החינמית של באמונה שלמה ❤️`,
      `${getPublicAppUrl()}`,
    ]
      .filter(Boolean)
      .join("\n");
    const url = `https://wa.me/?text=${encodeURIComponent(lines)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <section id="personal-reminders" className="pt-8 pb-12 px-4 scroll-mt-24">
      <div className="container max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
              <Bell className="w-5 h-5 text-navy-deep" strokeWidth={2.5} />
            </div>
            <div>
              <h3 className="text-2xl font-heading font-bold text-foreground flex items-center gap-2">
                התזכורות שלי
                <Sparkles className="w-4 h-4 text-gold" />
              </h3>
              <p className="text-sm text-muted-foreground">תזכורות אישיות שאת יוצרת — וגם משתפת עם החברות</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setEditingId(null);
                setForm({
                  ...emptyForm(),
                  title: "יום הולדת עברי",
                  recurrence: "hebrew_yearly",
                  remind_time: "09:00",
                });
                setOpen(true);
              }}
              className="gap-2"
            >
              <Cake className="w-4 h-4" />
              יום הולדת עברי
            </Button>
            <Button onClick={openNew} className="gap-2">
              <Plus className="w-4 h-4" />
              תזכורת חדשה
            </Button>
          </div>

        </div>

        {items.length > 0 && notifPerm !== "granted" && notifPerm !== "unsupported" && (
          <Card className="mb-3 border-amber-500/50 bg-amber-500/10">
            <CardContent className="p-3 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-start gap-2 text-sm">
                <Bell className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                <span className="text-foreground">
                  כדי שהתזכורות באמת יישלחו אלייך — צריך לאשר התראות בדפדפן
                </span>
              </div>
              <Button size="sm" onClick={ensureNotificationsEnabled} className="gap-1">
                <Bell className="w-3.5 h-3.5" />
                אפשרי התראות
              </Button>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <div className="text-center py-8 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin inline" />
          </div>
        ) : items.length === 0 ? (
          <Card className="border-dashed border-gold/40 bg-card/60">
            <CardContent className="p-8 text-center">
              <Bell className="w-10 h-10 mx-auto mb-3 text-gold/70" />
              <p className="font-bold text-foreground mb-1">עדיין אין לך תזכורות אישיות</p>
              <p className="text-sm text-muted-foreground mb-4">
                הוסיפי תזכורת ראשונה — לשתיית מים, ללימוד, ליום הולדת, לכל מה שחשוב לך ✨
              </p>
              <Button onClick={openNew} className="gap-2">
                <Plus className="w-4 h-4" />
                צרי תזכורת ראשונה
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {items.map((r) => (
              <Card
                key={r.id}
                className={`transition-all ${r.is_active ? "border-primary/40 shadow-gold" : "border-border opacity-60"}`}
              >
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-heading font-bold text-foreground leading-tight">{r.title}</h4>
                    <button
                      onClick={() => toggleActive(r)}
                      aria-label={r.is_active ? "כבי תזכורת" : "הפעילי תזכורת"}
                      className={`w-9 h-5 rounded-full flex items-center transition-all px-0.5 ${
                        r.is_active ? "bg-gradient-gold justify-end" : "bg-muted justify-start"
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-background shadow-sm" />
                    </button>
                  </div>
                  {r.description && (
                    <p className="text-xs text-muted-foreground leading-relaxed">{r.description}</p>
                  )}
                  <p className="text-xs text-gold inline-flex items-center gap-1.5">
                    <CalendarIcon className="w-3.5 h-3.5" />
                    {formatSchedule(r)}
                  </p>
                  <div className="flex items-center gap-2 pt-2 border-t border-border/50">
                    <button
                      onClick={() => shareToWhatsApp(r)}
                      className="inline-flex items-center gap-1 text-xs text-[#25D366] hover:underline"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      שתפי בוואטסאפ
                    </button>
                    <button
                      onClick={() => openEdit(r)}
                      className="ml-auto text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      עריכה
                    </button>
                    <button
                      onClick={() => remove(r.id)}
                      className="text-xs text-destructive hover:opacity-80 inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent dir="rtl" className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-gold" />
                {editingId ? "עריכת תזכורת" : "תזכורת אישית חדשה"}
              </DialogTitle>
              <DialogDescription>תזכורת רק בשבילך — תקבלי התראה לטלפון בזמן שתבחרי.</DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              <div>
                <Label>כותרת</Label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="למשל: לשתות מים"
                  maxLength={200}
                />
              </div>
              <div>
                <Label>תיאור (לא חובה)</Label>
                <Textarea
                  value={form.description ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="פרטים נוספים"
                  maxLength={1000}
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>חזרה</Label>
                  <Select
                    value={form.recurrence}
                    onValueChange={(v: Recurrence) => setForm((f) => ({ ...f, recurrence: v }))}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="once">חד-פעמי</SelectItem>
                      <SelectItem value="daily">יומי</SelectItem>
                      <SelectItem value="weekly">שבועי</SelectItem>
                      <SelectItem value="monthly">חודשי</SelectItem>
                      <SelectItem value="hebrew_yearly">שנתי לפי תאריך עברי</SelectItem>

                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>שעה</Label>
                  <Input
                    type="time"
                    value={form.remind_time}
                    onChange={(e) => setForm((f) => ({ ...f, remind_time: e.target.value }))}
                  />
                </div>
              </div>

              {form.recurrence === "once" && (
                <div>
                  <Label>תאריך</Label>
                  <Input
                    type="date"
                    value={form.remind_date ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, remind_date: e.target.value }))}
                  />
                </div>
              )}

              {form.recurrence === "weekly" && (
                <div>
                  <Label>יום בשבוע</Label>
                  <Select
                    value={String(form.weekday ?? 0)}
                    onValueChange={(v) => setForm((f) => ({ ...f, weekday: Number(v) }))}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {WEEKDAYS.map((w, i) => (
                        <SelectItem key={i} value={String(i)}>יום {w}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {form.recurrence === "monthly" && (
                <div>
                  <Label>יום בחודש (1–31)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={31}
                    value={form.day_of_month ?? 1}
                    onChange={(e) => setForm((f) => ({ ...f, day_of_month: Math.max(1, Math.min(31, Number(e.target.value) || 1)) }))}
                  />
                </div>
              )}

              {form.recurrence === "hebrew_yearly" && (
                <div className="space-y-3 rounded-lg border border-gold/30 bg-gold/5 p-3">
                  <div>
                    <Label>תאריך לועזי (להמרה אוטומטית לעברי)</Label>
                    <GregorianPicker
                      value={form.remind_date}
                      onChange={(iso) => {
                        const conv = gregToHebrew(iso);
                        if (conv) {
                          setForm((f) => ({
                            ...f,
                            hebrew_month: conv.month,
                            hebrew_day: conv.day,
                            remind_date: iso,
                          }));
                        } else {
                          setForm((f) => ({ ...f, remind_date: iso }));
                        }
                      }}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      בחרי שנה / חודש / יום — או הזיני ידנית את התאריך העברי למטה
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>חודש עברי</Label>
                      <Select
                        value={String(form.hebrew_month ?? 7)}
                        onValueChange={(v) => setForm((f) => ({ ...f, hebrew_month: Number(v) }))}
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {HEB_MONTHS.map((m) => (
                            <SelectItem key={m.value} value={String(m.value)}>{m.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>יום בחודש</Label>
                      <Select
                        value={String(form.hebrew_day ?? 1)}
                        onValueChange={(v) => setForm((f) => ({ ...f, hebrew_day: Number(v) }))}
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent className="max-h-64">
                          {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
                            <SelectItem key={d} value={String(d)}>{gematriya(d)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <p className="text-xs text-gold">
                    תזכורת תישלח ב־{hebrewDateLabel(form.hebrew_month ?? 7, form.hebrew_day ?? 1)} בכל שנה
                  </p>
                </div>
              )}
            </div>


            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setOpen(false)}>
                <X className="w-4 h-4" />
                ביטול
              </Button>
              <Button onClick={save} disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "שמרי"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </section>
  );
};

export default PersonalRemindersSection;
