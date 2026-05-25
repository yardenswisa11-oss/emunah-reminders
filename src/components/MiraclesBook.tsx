import { useEffect, useState } from "react";
import { Mic, Square, Loader2, Trash2, Share2, MapPin, Calendar, Sparkles, BookHeart, Globe, Users, Lock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useGender } from "@/hooks/useGender";
import { supabase } from "@/integrations/supabase/client";
import { useAudioRecorder, blobToBase64 } from "@/hooks/useAudioRecorder";
import { shareToWhatsApp } from "@/lib/share";

type Scope = "private" | "family" | "public";

interface Miracle {
  id: string;
  user_id: string;
  title: string;
  transcript: string | null;
  location: string | null;
  miracle_date: string | null;
  audio_path: string | null;
  scope: Scope;
  created_at: string;
}

const scopeLabel: Record<Scope, { label: string; icon: typeof Lock }> = {
  private: { label: "פרטי", icon: Lock },
  family: { label: "משפחתי", icon: Users },
  public: { label: "חיזוק כללי", icon: Globe },
};

const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

const MiraclesBook = () => {
  const { user } = useAuth();
  const { g } = useGender();
  const { toast } = useToast();
  const recorder = useAudioRecorder();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"mine" | "public">("mine");
  const [mine, setMine] = useState<Miracle[]>([]);
  const [community, setCommunity] = useState<Miracle[]>([]);

  // form state
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [miracleDate, setMiracleDate] = useState(new Date().toISOString().slice(0, 10));
  const [scope, setScope] = useState<Scope>("private");
  const [transcript, setTranscript] = useState("");
  const [pendingBlob, setPendingBlob] = useState<{ blob: Blob; mime: string } | null>(null);
  const [transcribing, setTranscribing] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadMine = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("personal_miracles")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setMine((data as Miracle[]) || []);
  };

  const loadCommunity = async () => {
    const { data } = await supabase
      .from("personal_miracles")
      .select("*")
      .eq("scope", "public")
      .order("created_at", { ascending: false })
      .limit(50);
    setCommunity((data as Miracle[]) || []);
  };

  useEffect(() => {
    if (user) loadMine();
    loadCommunity();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleStop = async () => {
    const result = await recorder.stop();
    setPendingBlob(result);
    setTranscribing(true);
    try {
      const b64 = await blobToBase64(result.blob);
      const { data, error } = await supabase.functions.invoke("transcribe-miracle", {
        body: { audio_base64: b64, mime_type: result.mime },
      });
      if (error) throw error;
      if (data?.error === "rate_limit") {
        toast({ title: "יותר מדי בקשות", description: g("נסי שוב בעוד דקה", "נסה שוב בעוד דקה"), variant: "destructive" });
      } else if (data?.error === "payment_required") {
        toast({ title: "נדרשת הוספת קרדיטים", description: "השירות אינו זמין כרגע", variant: "destructive" });
      } else if (data?.transcript) {
        setTranscript(data.transcript);
        toast({ title: "תומלל בהצלחה ✨" });
      }
    } catch (e) {
      console.error(e);
      toast({ title: "תמלול נכשל", description: "ניתן לכתוב ידנית", variant: "destructive" });
    } finally {
      setTranscribing(false);
    }
  };

  const resetForm = () => {
    setTitle("");
    setLocation("");
    setMiracleDate(new Date().toISOString().slice(0, 10));
    setScope("private");
    setTranscript("");
    setPendingBlob(null);
    recorder.cancel();
  };

  const handleSave = async () => {
    if (!user) {
      toast({ title: "יש להתחבר תחילה", variant: "destructive" });
      return;
    }
    if (!title.trim()) {
      toast({ title: "נא להזין כותרת", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      let audio_path: string | null = null;
      if (pendingBlob) {
        const ext = pendingBlob.mime.includes("mp4") ? "m4a" : "webm";
        const path = `${user.id}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("miracles-audio")
          .upload(path, pendingBlob.blob, { contentType: pendingBlob.mime });
        if (upErr) throw upErr;
        audio_path = path;
      }
      const { error } = await supabase.from("personal_miracles").insert({
        user_id: user.id,
        title: title.trim(),
        transcript: transcript.trim() || null,
        location: location.trim() || null,
        miracle_date: miracleDate || null,
        audio_path,
        scope,
      });
      if (error) throw error;
      toast({ title: "הנס נשמר 🙏" });
      resetForm();
      setOpen(false);
      loadMine();
      if (scope === "public") loadCommunity();
    } catch (e: any) {
      toast({ title: "שמירה נכשלה", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (m: Miracle) => {
    if (!confirm("למחוק את הנס?")) return;
    if (m.audio_path) {
      await supabase.storage.from("miracles-audio").remove([m.audio_path]);
    }
    await supabase.from("personal_miracles").delete().eq("id", m.id);
    loadMine();
    loadCommunity();
  };

  const handleShare = (m: Miracle) => {
    const text = `🌟 נס פרטי${m.title ? `: ${m.title}` : ""}\n${m.transcript ?? ""}${
      m.location ? `\n📍 ${m.location}` : ""
    }${m.miracle_date ? `\n📅 ${new Date(m.miracle_date).toLocaleDateString("he-IL")}` : ""}\n\n"מודה אני לפניך"`;
    shareToWhatsApp(text);
  };

  const playAudio = async (path: string) => {
    const { data, error } = await supabase.storage
      .from("miracles-audio")
      .createSignedUrl(path, 3600);
    if (error || !data) {
      toast({ title: "לא ניתן לטעון הקלטה", variant: "destructive" });
      return;
    }
    new Audio(data.signedUrl).play();
  };

  const renderMiracle = (m: Miracle, owned: boolean) => {
    const ScopeIcon = scopeLabel[m.scope].icon;
    return (
      <Card key={m.id} className="p-4 space-y-2 bg-card/60 backdrop-blur border-primary/10">
        <div className="flex items-start justify-between gap-2">
          <h4 className="font-semibold text-foreground flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            {m.title}
          </h4>
          <Badge variant="secondary" className="text-xs flex items-center gap-1">
            <ScopeIcon className="w-3 h-3" />
            {scopeLabel[m.scope].label}
          </Badge>
        </div>
        {m.transcript && (
          <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
            {m.transcript}
          </p>
        )}
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          {m.miracle_date && (
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {new Date(m.miracle_date).toLocaleDateString("he-IL")}
            </span>
          )}
          {m.location && (
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {m.location}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          {m.audio_path && owned && (
            <Button size="sm" variant="outline" onClick={() => playAudio(m.audio_path!)}>
              ▶ הקלטה
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => handleShare(m)}>
            <Share2 className="w-3 h-3 ml-1" /> שתפי
          </Button>
          {owned && (
            <Button size="sm" variant="ghost" onClick={() => handleDelete(m)}>
              <Trash2 className="w-3 h-3 text-destructive" />
            </Button>
          )}
        </div>
      </Card>
    );
  };

  return (
    <section className="px-4 py-6">
      <Card className="p-5 bg-gradient-to-br from-amber-50/60 via-rose-50/40 to-background dark:from-amber-950/20 dark:via-rose-950/10 border-amber-200/40">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <BookHeart className="w-6 h-6 text-rose-500" />
            <div>
              <h3 className="text-lg font-bold text-foreground">ספר הניסים שלי</h3>
              <p className="text-xs text-muted-foreground">תיעוד אישי של ניסים גלויים ונסתרים</p>
            </div>
          </div>

          <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
            <DialogTrigger asChild>
              <Button size="sm" className="bg-gradient-to-r from-amber-500 to-rose-500 text-white">
                <Sparkles className="w-4 h-4 ml-1" /> תיעוד נס
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>תיעוד נס חדש</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                {/* Recording */}
                <div className="rounded-lg border bg-muted/30 p-4 text-center space-y-3">
                  {recorder.recording ? (
                    <>
                      <div className="text-2xl font-mono text-rose-500 animate-pulse">
                        ● {fmtTime(recorder.elapsed)}
                      </div>
                      <Button onClick={handleStop} variant="destructive">
                        <Square className="w-4 h-4 ml-1" /> עצור והפיק תמלול
                      </Button>
                    </>
                  ) : transcribing ? (
                    <div className="flex items-center justify-center gap-2 text-muted-foreground py-3">
                      <Loader2 className="w-4 h-4 animate-spin" /> מתמללת בעברית...
                    </div>
                  ) : pendingBlob ? (
                    <div className="text-sm text-muted-foreground space-y-2">
                      <div>✓ הקלטה נשמרה</div>
                      <Button size="sm" variant="outline" onClick={() => { setPendingBlob(null); recorder.start(); }}>
                        <Mic className="w-4 h-4 ml-1" /> הקלטה חדשה
                      </Button>
                    </div>
                  ) : (
                    <Button onClick={() => recorder.start()} className="bg-rose-500 hover:bg-rose-600 text-white">
                      <Mic className="w-4 h-4 ml-1" /> {g("התחילי הקלטה", "התחל הקלטה")}
                    </Button>
                  )}
                </div>

                <div>
                  <Label>כותרת הנס *</Label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="לדוגמה: הצלה בדרך"
                    maxLength={120}
                  />
                </div>

                <div>
                  <Label>תיאור / תמלול</Label>
                  <Textarea
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                    placeholder={g("ספרי את הנס... (יתמלא אוטומטית מההקלטה)", "ספר את הנס... (יתמלא אוטומטית מההקלטה)")}
                    rows={5}
                    maxLength={4000}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>תאריך</Label>
                    <Input type="date" value={miracleDate} onChange={(e) => setMiracleDate(e.target.value)} />
                  </div>
                  <div>
                    <Label>מקום</Label>
                    <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="ירושלים" maxLength={100} />
                  </div>
                </div>

                <div>
                  <Label>שיתוף</Label>
                  <Select value={scope} onValueChange={(v) => setScope(v as Scope)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="private">🔒 פרטי — לי בלבד</SelectItem>
                      <SelectItem value="family">👨‍👩‍👧 משפחתי — לחיזוק המשפחה</SelectItem>
                      <SelectItem value="public">🌍 חיזוק כללי — לכל הקהילה</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button onClick={handleSave} disabled={saving || !title.trim()} className="w-full">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : g("שמרי בספר הניסים", "שמור בספר הניסים")}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="mine">הניסים שלי ({mine.length})</TabsTrigger>
            <TabsTrigger value="public">חיזוק מהקהילה ({community.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="mine" className="space-y-3 mt-3">
            {!user ? (
              <p className="text-sm text-muted-foreground text-center py-6">יש להתחבר כדי לתעד ניסים</p>
            ) : mine.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                עדיין לא תיעדת ניסים. כל יום מלא בניסים — בואי נתחיל ✨
              </p>
            ) : (
              mine.map((m) => renderMiracle(m, true))
            )}
          </TabsContent>
          <TabsContent value="public" className="space-y-3 mt-3">
            {community.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">עדיין אין ניסים משותפים</p>
            ) : (
              community.map((m) => renderMiracle(m, m.user_id === user?.id))
            )}
          </TabsContent>
        </Tabs>
      </Card>
    </section>
  );
};

export default MiraclesBook;
