import { useEffect, useMemo, useState } from "react";
import { Heart, Plus, Loader2, Trash2, Share2, BookOpen, ChevronDown, ChevronUp } from "lucide-react";
import kotelHero from "@/assets/kotel-hero.jpg";
import LivePrayerCount from "@/components/LivePrayerCount";
import { shareNative } from "@/lib/share";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type PrayerCategory =
  | "refuah"
  | "shidduch"
  | "parnasa"
  | "zera"
  | "shalom_bayit"
  | "aliyat_neshama"
  | "other";

const CATEGORY_LABEL: Record<PrayerCategory, string> = {
  refuah: "רפואה שלמה 💚",
  shidduch: "זיווג הגון 💍",
  parnasa: "פרנסה בשפע 🌾",
  zera: "זרע של קיימא 👶",
  shalom_bayit: "שלום בית ❤️",
  aliyat_neshama: "עליית נשמה 🕯️",
  other: "תפילה כללית ✨",
};

interface PrayerRequest {
  id: string;
  user_id: string;
  name_for_prayer: string;
  category: PrayerCategory;
  note: string | null;
  prayer_count: number;
  created_at: string;
}

// Deterministic hash from string → integer
const hashStr = (s: string): number => {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
};

// Tehillim chapter (1..150) deterministic per prayer
const tehillimFor = (prayerId: string): number =>
  (hashStr(prayerId) % 150) + 1;

// Deterministic shuffle: stable per (userId, date)
const pickDailyFive = (
  list: PrayerRequest[],
  seed: string,
  count = 5,
): PrayerRequest[] => {
  if (list.length <= count) return list;
  const scored = list.map((p) => ({
    p,
    s: hashStr(seed + ":" + p.id),
  }));
  scored.sort((a, b) => a.s - b.s);
  return scored.slice(0, count).map((x) => x.p);
};

const TehillimReader = ({ chapter }: { chapter: number }) => {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(false);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && !text && !loading) {
      setLoading(true);
      setErr(false);
      try {
        const r = await fetch(
          `https://www.sefaria.org/api/texts/Psalms.${chapter}?lang=he&context=0&commentary=0`,
        );
        const j = await r.json();
        const he = Array.isArray(j.he) ? j.he : [];
        const clean = he.map((v: string) => v.replace(/<[^>]+>/g, "").trim()).filter(Boolean);
        setText(clean);
      } catch {
        setErr(true);
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="mb-3">
      <button
        onClick={toggle}
        className="w-full inline-flex items-center justify-between gap-2 rounded-lg bg-gold/10 hover:bg-gold/20 border border-gold/30 px-3 py-2 text-[12px] text-gold font-bold"
      >
        <span className="inline-flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5" />
          פרק תהילים {chapter} לאמירה
        </span>
        {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>
      {open && (
        <div className="mt-2 rounded-lg bg-black/30 border border-gold/20 p-3 max-h-72 overflow-y-auto text-right" dir="rtl">
          {loading ? (
            <div className="flex justify-center py-3">
              <Loader2 className="w-4 h-4 animate-spin text-gold" />
            </div>
          ) : err ? (
            <p className="text-xs text-warm-white/70">
              לא הצלחנו לטעון.{" "}
              <a
                href={`https://www.sefaria.org.il/Psalms.${chapter}?lang=he`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gold underline"
              >
                לפתיחה באתר
              </a>
            </p>
          ) : (
            <div className="space-y-1.5 text-warm-white/90 text-[13px] leading-relaxed font-heading">
              {text?.map((v, i) => (
                <p key={i}>
                  <span className="text-gold/70 text-[10px] align-top ml-1">{i + 1}</span>
                  {v}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const PrayerWall = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<PrayerRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [myAcks, setMyAcks] = useState<Set<string>>(new Set());
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<PrayerCategory>("refuah");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [ackingId, setAckingId] = useState<string | null>(null);

  const todayIso = () =>
    new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });

  useEffect(() => {
    if (!user) {
      setItems([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    const load = async () => {
      const [{ data: prayers }, { data: acks }] = await Promise.all([
        supabase
          .from("prayer_requests")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(50),
        supabase
          .from("prayer_acknowledgments")
          .select("prayer_id")
          .eq("user_id", user.id)
          .eq("ack_date", todayIso()),
      ]);
      if (cancelled) return;
      if (prayers) setItems(prayers as PrayerRequest[]);
      if (acks) setMyAcks(new Set(acks.map((a) => a.prayer_id)));
      setLoading(false);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const submitPrayer = async () => {
    if (!user || !name.trim() || submitting) return;
    setSubmitting(true);
    const { data, error } = await supabase
      .from("prayer_requests")
      .insert({
        user_id: user.id,
        name_for_prayer: name.trim(),
        category,
        note: note.trim() || null,
      })
      .select()
      .single();
    setSubmitting(false);
    if (error || !data) {
      toast({ title: "שגיאה", description: "לא הצלחנו לשמור. נסי שוב.", variant: "destructive" });
      return;
    }
    setItems((prev) => [data as PrayerRequest, ...prev]);
    setName("");
    setNote("");
    setCategory("refuah");
    setAddOpen(false);
    toast({ title: "נוסף לקיר 🙏", description: "כולם יוכלו להתפלל עליו" });
  };

  const ack = async (prayer: PrayerRequest) => {
    if (!user || myAcks.has(prayer.id) || ackingId) return;
    setAckingId(prayer.id);
    // Optimistic
    setMyAcks((prev) => new Set(prev).add(prayer.id));
    setItems((prev) =>
      prev.map((p) =>
        p.id === prayer.id ? { ...p, prayer_count: p.prayer_count + 1 } : p,
      ),
    );
    const { error } = await supabase.from("prayer_acknowledgments").insert({
      prayer_id: prayer.id,
      user_id: user.id,
      ack_date: todayIso(),
    });
    setAckingId(null);
    if (error) {
      // Revert
      setMyAcks((prev) => {
        const next = new Set(prev);
        next.delete(prayer.id);
        return next;
      });
      setItems((prev) =>
        prev.map((p) =>
          p.id === prayer.id ? { ...p, prayer_count: Math.max(0, p.prayer_count - 1) } : p,
        ),
      );
    }
  };

  const removePrayer = async (id: string) => {
    if (!user) return;
    setItems((prev) => prev.filter((p) => p.id !== id));
    await supabase.from("prayer_requests").delete().eq("id", id);
  };

  const todaySeed = todayIso();
  const dailyItems = useMemo(() => {
    if (!user) return [] as PrayerRequest[];
    const mine = items.filter((p) => p.user_id === user.id);
    const others = items.filter((p) => p.user_id !== user.id);
    const picked = pickDailyFive(others, user.id + ":" + todaySeed, 5);
    // Always show user's own + 5 random others (dedup)
    const seen = new Set<string>();
    return [...mine, ...picked].filter((p) => {
      if (seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });
  }, [items, user, todaySeed]);

  const Hero = (
    <div className="relative rounded-2xl overflow-hidden border border-gold/40 shadow-gold-lg mb-5">
      <img
        src={kotelHero}
        alt="הכותל המערבי בירושלים"
        width={1536}
        height={896}
        loading="lazy"
        className="w-full h-48 sm:h-64 object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-navy-deep via-navy-deep/70 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-4 text-center">
        <div className="inline-flex items-center justify-center gap-2 mb-1">
          <span className="h-px w-8 bg-gradient-to-l from-gold to-transparent" />
          <Heart className="w-5 h-5 text-gold fill-gold/40" />
          <span className="h-px w-8 bg-gradient-to-r from-gold to-transparent" />
        </div>
        <h2 className="text-2xl font-heading font-bold text-gradient-gold drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
          קיר התפילה שלנו
        </h2>
        <p className="text-warm-white text-sm mt-1 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
          מתפללים אחד על השני
        </p>
      </div>
    </div>
  );

  if (!user) {
    return (
      <section id="prayer-wall" className="mx-auto max-w-2xl px-4 py-10 scroll-mt-24">
        {Hero}
        <div className="rounded-2xl border border-gold/30 bg-gradient-to-br from-navy-deep to-black p-6 text-center">
          <Heart className="w-7 h-7 text-gold mx-auto mb-2" />
          <p className="text-warm-white/90 text-sm">
            התחבר/י כדי להוסיף שם לתפילה ולהתפלל על אחרים 🙏
          </p>
        </div>
      </section>
    );
  }

  return (
    <section id="prayer-wall" className="mx-auto max-w-2xl px-4 py-10 scroll-mt-24">
      {Hero}

      <div className="rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 mb-4 text-center">
        <p className="text-gold text-sm font-bold leading-snug">
          "כל המתפלל על חברו והוא צריך לאותו דבר — הוא נענה תחילה" 💛
        </p>
        <p className="text-warm-white/60 text-[11px] mt-1">(בבא קמא צ"ב)</p>
      </div>

      <div className="text-center mb-5">
        <p className="text-warm-white/80 text-sm">
          5 שמות לתפילה היום — מתחלף מחר 🔁
        </p>
        <div className="mt-3 flex justify-center">
          <LivePrayerCount />
        </div>
      </div>

      <button
        onClick={() => setAddOpen(true)}
        className="w-full mb-5 inline-flex items-center justify-center gap-2 rounded-xl bg-gold/20 hover:bg-gold/30 text-gold border border-gold/40 px-4 py-3 text-sm font-bold transition-colors"
      >
        <Plus className="w-4 h-4" />
        הוסף/י שם לתפילה
      </button>


      {loading ? (
        <div className="text-center text-warm-white/60 py-8">
          <Loader2 className="w-5 h-5 animate-spin mx-auto" />
        </div>
      ) : dailyItems.length === 0 ? (
        <p className="text-center text-warm-white/60 py-8 text-sm">
          הקיר ריק. היה/י הראשון/ה להוסיף שם 💛
        </p>
      ) : (
        <ul className="space-y-3">
          {dailyItems.map((p) => {
            const acked = myAcks.has(p.id);
            const isMine = p.user_id === user.id;
            const chapter = tehillimFor(p.id);
            const tehillimUrl = `https://www.sefaria.org.il/Psalms.${chapter}?lang=he`;
            return (
              <li
                key={p.id}
                className="rounded-xl border border-gold/25 bg-navy-deep/80 p-4 backdrop-blur-sm"
              >
                <div className="flex items-start justify-between gap-3 mb-1">
                  <div className="flex-1 min-w-0">
                    <p className="text-base font-bold text-warm-white truncate">
                      {p.name_for_prayer}
                    </p>
                    <p className="text-xs text-gold/80 mt-0.5">
                      {CATEGORY_LABEL[p.category]}
                    </p>
                  </div>
                  {isMine && (
                    <button
                      onClick={() => removePrayer(p.id)}
                      className="text-red-300/70 hover:text-red-300 p-1"
                      aria-label="מחקי"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {p.note && (
                  <p className="text-sm text-warm-white/80 leading-snug mb-3 border-r-2 border-gold/30 pr-2">
                    {p.note}
                  </p>
                )}

                <a
                  href={tehillimUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-navy-deep border border-gold/30 px-2.5 py-1.5 text-[11px] text-gold hover:bg-gold/10 mb-3"
                >
                  📖 פרק תהילים {chapter} לאמירה
                </a>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-warm-white/60">
                    {p.prayer_count > 0
                      ? `${p.prayer_count} ${p.prayer_count === 1 ? "התפלל/ה" : "התפללו"}`
                      : "היה/י הראשון/ה להתפלל"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() =>
                        shareNative(
                          `🙏 בקשת תפילה: ${p.name_for_prayer}\n${CATEGORY_LABEL[p.category]}${p.note ? `\n"${p.note}"` : ""}\n\n📖 אמרו פרק תהילים ${chapter} ולחצו "התפללתי" באפליקציה:\n${window.location.origin}/#prayer-wall\n\n"כל המתפלל על חברו נענה תחילה" 💛`,
                          "בקשת תפילה",
                          window.location.origin + "/#prayer-wall",
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                      aria-label="שתף בוואטסאפ"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => ack(p)}
                      disabled={acked || ackingId === p.id}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border transition-all active:scale-95",
                        acked
                          ? "bg-emerald-600/20 text-emerald-200 border-emerald-500/40 cursor-default"
                          : "bg-gold/15 hover:bg-gold/25 text-gold border-gold/40",
                      )}
                    >
                      <Heart className={cn("w-3.5 h-3.5", acked && "fill-emerald-300")} />
                      {acked ? "התפללתי היום" : "התפללתי"}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent
          dir="rtl"
          className="max-w-md bg-navy-deep border-gold/40 text-warm-white"
        >
          <DialogHeader>
            <DialogTitle className="text-gold text-right">
              הוסף/י שם לתפילה
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 mt-2">
            <div>
              <label className="text-xs text-warm-white/80 block mb-1">
                שם פרטי + שם האם (לדוגמה: שרה בת רחל)
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="שרה בת רחל"
                className="bg-black/40 border-gold/30 text-warm-white text-right"
                dir="rtl"
                maxLength={80}
              />
            </div>

            <div>
              <label className="text-xs text-warm-white/80 block mb-1">
                בשביל מה מתפללים?
              </label>
              <Select value={category} onValueChange={(v) => setCategory(v as PrayerCategory)}>
                <SelectTrigger className="bg-black/40 border-gold/30 text-warm-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(CATEGORY_LABEL) as PrayerCategory[]).map((c) => (
                    <SelectItem key={c} value={c}>
                      {CATEGORY_LABEL[c]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs text-warm-white/80 block mb-1">
                הוסף/י מילה אישית (אופציונלי)
              </label>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="לדוגמה: בניתוח בשבוע הבא"
                className="bg-black/40 border-gold/30 text-warm-white text-right"
                dir="rtl"
                maxLength={200}
                rows={3}
              />
            </div>

            <button
              onClick={submitPrayer}
              disabled={!name.trim() || submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gold/20 hover:bg-gold/30 disabled:opacity-50 text-gold border border-gold/40 px-4 py-3 text-sm font-bold transition-colors"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "הוסף/י לקיר 💛"
              )}
            </button>
            <p className="text-[10px] text-warm-white/50 text-center">
              השם יוצג לכל המחוברים. ימחק אוטומטית אחרי 60 יום.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default PrayerWall;
