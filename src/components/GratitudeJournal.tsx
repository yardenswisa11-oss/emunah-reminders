import { useEffect, useState } from "react";
import { Heart, Plus, Loader2, Trash2, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface GratitudeEntry {
  id: string;
  content: string;
  entry_date: string;
  created_at: string;
}

const PROMPTS = [
  "על מה את/ה מודה היום להשם?",
  "איזה נס קטן קרה לך היום?",
  "מי האדם שגרם לך לחייך היום?",
  "איזו ברכה גילית היום שלא שמת לב אליה קודם?",
  "על איזו תכונה בעצמך את/ה מודה?",
];

export default function GratitudeJournal() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<GratitudeEntry[]>([]);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [prompt] = useState(() => PROMPTS[Math.floor(Math.random() * PROMPTS.length)]);

  const today = new Date().toISOString().slice(0, 10);
  const todayEntries = entries.filter((e) => e.entry_date === today);
  const remaining = Math.max(0, 3 - todayEntries.length);

  const fetchEntries = async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("gratitude_entries")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(30);
    if (!error && data) setEntries(data as GratitudeEntry[]);
    setLoading(false);
  };

  useEffect(() => {
    if (open && user) fetchEntries();
  }, [open, user]);

  const handleSubmit = async () => {
    if (!user || !content.trim()) return;
    if (remaining === 0) {
      toast({ title: "מקסימום 3 רישומים ביום", description: "תוכל/י להוסיף עוד מחר 💛" });
      return;
    }
    setSubmitting(true);
    const { error } = await supabase
      .from("gratitude_entries")
      .insert({ user_id: user.id, content: content.trim() });
    setSubmitting(false);
    if (error) {
      toast({ title: "שגיאה", description: error.message, variant: "destructive" });
      return;
    }
    setContent("");
    toast({ title: "ברוך השם 🙏", description: "הכרת הטוב שלך נשמרה" });
    fetchEntries();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("gratitude_entries").delete().eq("id", id);
    if (error) {
      toast({ title: "שגיאה במחיקה", variant: "destructive" });
      return;
    }
    setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  if (!user) return null;

  // Group entries by date
  const grouped = entries.reduce<Record<string, GratitudeEntry[]>>((acc, e) => {
    (acc[e.entry_date] ||= []).push(e);
    return acc;
  }, {});

  const formatDate = (d: string) => {
    if (d === today) return "היום";
    const date = new Date(d);
    return date.toLocaleDateString("he-IL", { day: "numeric", month: "long" });
  };

  return (
    <section id="gratitude" className="scroll-mt-24 px-4 py-6">
      <div className="max-w-2xl mx-auto">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <button className="w-full rounded-2xl bg-gradient-to-br from-amber-200 via-rose-100 to-pink-200 dark:from-amber-900/60 dark:via-rose-900/50 dark:to-pink-900/60 border-2 border-amber-400 dark:border-amber-600 p-5 text-right shadow-md hover:shadow-lg transition-all">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-gradient-to-br from-amber-500 to-rose-500 flex items-center justify-center text-white shadow-md shrink-0">
                  <Heart className="h-6 w-6 fill-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-amber-950 dark:text-amber-50 text-lg">יומן הכרת הטוב</h3>
                  <p className="text-sm text-amber-900 dark:text-amber-100">
                    {todayEntries.length > 0
                      ? `רשמת היום ${todayEntries.length} ${todayEntries.length === 1 ? "דבר" : "דברים"} 💛`
                      : "על מה את/ה מודה היום?"}
                  </p>
                </div>
                <Sparkles className="h-5 w-5 text-amber-600 dark:text-amber-300 shrink-0" />
              </div>
            </button>
          </DialogTrigger>

          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-rose-500 fill-rose-500" />
                יומן הכרת הטוב
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <div className="rounded-xl bg-amber-100 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 p-3 text-sm text-amber-950 dark:text-amber-50 font-medium">
                {prompt}
              </div>

              <div className="space-y-2">
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="אני מודה על..."
                  maxLength={300}
                  rows={3}
                  disabled={remaining === 0 || submitting}
                  className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 border-amber-300 dark:border-amber-800 placeholder:text-slate-400"
                />
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{remaining > 0 ? `נותרו ${remaining} רישומים להיום` : "הגעת למקסימום היומי 💛"}</span>
                  <span>{content.length}/300</span>
                </div>
                <Button
                  onClick={handleSubmit}
                  disabled={!content.trim() || remaining === 0 || submitting}
                  className="w-full"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : (
                    <><Plus className="h-4 w-4 ml-1" /> הוסף הכרת הטוב</>
                  )}
                </Button>
              </div>

              <div className="border-t pt-4">
                <h4 className="text-sm font-semibold mb-3 text-muted-foreground">הרישומים שלי</h4>
                {loading ? (
                  <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin" /></div>
                ) : entries.length === 0 ? (
                  <p className="text-center text-sm text-muted-foreground py-6">
                    עדיין אין רישומים. התחל/י עכשיו 💛
                  </p>
                ) : (
                  <div className="space-y-3">
                    {Object.entries(grouped).map(([date, items]) => (
                      <div key={date}>
                        <div className="text-xs font-medium text-muted-foreground mb-1">
                          {formatDate(date)}
                        </div>
                        <div className="space-y-1.5">
                          {items.map((e) => (
                            <div
                              key={e.id}
                              className="group flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-slate-800 border border-amber-200 dark:border-slate-700 p-2.5 text-sm text-slate-900 dark:text-slate-50"
                            >
                              <Heart className="h-3.5 w-3.5 text-rose-400 fill-rose-400 mt-0.5 shrink-0" />
                              <p className="flex-1">{e.content}</p>
                              <button
                                onClick={() => handleDelete(e.id)}
                                className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                                aria-label="מחק"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </section>
  );
}
