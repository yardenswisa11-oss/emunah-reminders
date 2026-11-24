import { useEffect, useState } from "react";
import { Heart, Loader2, Edit3, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useGender } from "@/hooks/useGender";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import SpeakButton from "@/components/SpeakButton";

interface PersonalProfile {
  first_name: string | null;
  last_name: string | null;
  spouse_name: string | null;
  children_names: string | null;
  prayer_names: string | null;
  gender: string | null;
}

const buildPrayer = (p: PersonalProfile) => {
  const me = [p.first_name, p.last_name].filter(Boolean).join(" ").trim();
  const isFemale = p.gender === "female";
  const lines: string[] = [];
  lines.push("ריבונו של עולם, יהי רצון מלפניך");
  lines.push(`שתשמור${isFemale ? "י" : ""} עליי ${me || "ועל ביתי"} ועל כל אשר לי.`);
  if (p.spouse_name) {
    lines.push(
      `שלח${isFemale ? "י" : ""} ברכה והצלחה ל${isFemale ? "בעלי" : "אשתי"} ${p.spouse_name}, ושמור${isFemale ? "י" : ""} עליו/ה מכל רע.`,
    );
  }
  if (p.children_names) {
    lines.push(`ברך נא את ילדיי ${p.children_names} בבריאות, חכמה ויראת שמיים.`);
  }
  if (p.prayer_names) {
    lines.push(`ושלח רפואה שלמה והצלחה ל${p.prayer_names}.`);
  }
  lines.push("שיהיה לנו יום מבורך, מתוך אהבה, שמחה ושלום בית. אמן.");
  return lines.join("\n");
};

const PersonalPrayer = () => {
  const { user } = useAuth();
  const { g } = useGender();
  const { toast } = useToast();
  const [profile, setProfile] = useState<PersonalProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Edit form state
  const [spouseName, setSpouseName] = useState("");
  const [childrenNames, setChildrenNames] = useState("");
  const [prayerNames, setPrayerNames] = useState("");

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("first_name, last_name, spouse_name, children_names, prayer_names, gender")
        .eq("user_id", user.id)
        .maybeSingle();
      if (cancelled) return;
      if (data) {
        setProfile(data as PersonalProfile);
        setSpouseName(data.spouse_name || "");
        setChildrenNames(data.children_names || "");
        setPrayerNames(data.prayer_names || "");
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const save = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        spouse_name: spouseName.trim() || null,
        children_names: childrenNames.trim() || null,
        prayer_names: prayerNames.trim() || null,
      })
      .eq("user_id", user.id);
    setSaving(false);
    if (error) {
      toast({ title: "שגיאה", description: "לא הצלחנו לשמור", variant: "destructive" });
      return;
    }
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            spouse_name: spouseName.trim() || null,
            children_names: childrenNames.trim() || null,
            prayer_names: prayerNames.trim() || null,
          }
        : prev,
    );
    setEditOpen(false);
    toast({ title: "נשמר 💛", description: "התפילה האישית שלך מעודכנת" });
  };

  if (!user || loading) return null;

  const hasNames =
    profile?.spouse_name || profile?.children_names || profile?.prayer_names;
  const prayerText = profile ? buildPrayer(profile) : "";

  return (
    <section id="personal-prayer" className="mx-auto max-w-2xl px-4 py-8">
      <div className="rounded-2xl border border-rose-400/30 bg-gradient-to-br from-rose-950/40 to-navy-deep p-5 backdrop-blur-xs">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-rose-300" />
            <h3 className="text-lg font-bold text-rose-100">התפילה האישית שלי</h3>
          </div>
          <div className="flex items-center gap-1">
            {hasNames && <SpeakButton text={prayerText} />}
            <button
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 px-2.5 py-1 text-xs text-rose-100"
            >
              <Edit3 className="w-3 h-3" />
              {hasNames ? "עריכה" : g("הוסיפי שמות", "הוסף שמות")}
            </button>
          </div>
        </div>

        {hasNames ? (
          <p className="text-sm text-warm-white/90 leading-relaxed whitespace-pre-line">
            {prayerText}
          </p>
        ) : (
          <p className="text-sm text-warm-white/70 leading-relaxed">
            הוסיפי את השמות של הקרובים אליך — בן/בת זוג, ילדים, חולים — ונבנה לך תפילה אישית
            שתוכלי לומר כל בוקר.
          </p>
        )}
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent dir="rtl" className="max-w-md bg-navy-deep border-gold/40 text-warm-white">
          <DialogHeader>
            <DialogTitle className="text-rose-100 text-right">השמות שלי לתפילה</DialogTitle>
          </DialogHeader>

          <div className="space-y-3 mt-2">
            <div>
              <label className="text-xs text-warm-white/80 block mb-1">
                שם בן/בת הזוג
              </label>
              <Input
                value={spouseName}
                onChange={(e) => setSpouseName(e.target.value)}
                placeholder="לדוגמה: דוד בן רחל"
                className="bg-black/40 border-gold/30 text-warm-white text-right"
                dir="rtl"
                maxLength={80}
              />
            </div>

            <div>
              <label className="text-xs text-warm-white/80 block mb-1">
                שמות הילדים (מופרדים בפסיק)
              </label>
              <Input
                value={childrenNames}
                onChange={(e) => setChildrenNames(e.target.value)}
                placeholder="לדוגמה: שירה, נועם, איתי"
                className="bg-black/40 border-gold/30 text-warm-white text-right"
                dir="rtl"
                maxLength={200}
              />
            </div>

            <div>
              <label className="text-xs text-warm-white/80 block mb-1">
                שמות נוספים לתפילה (חולים, יקירים)
              </label>
              <Textarea
                value={prayerNames}
                onChange={(e) => setPrayerNames(e.target.value)}
                placeholder="לדוגמה: שרה בת מרים, יוסי בן חנה"
                className="bg-black/40 border-gold/30 text-warm-white text-right"
                dir="rtl"
                maxLength={300}
                rows={3}
              />
            </div>

            <button
              onClick={save}
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 disabled:opacity-50 text-rose-100 border border-rose-400/40 px-4 py-3 text-sm font-bold transition-colors"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4" /> שמירה</>}
            </button>
            <p className="text-[10px] text-warm-white/50 text-center">
              השמות נשמרים אצלך בלבד, אף אחד אחר לא רואה אותם.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default PersonalPrayer;
