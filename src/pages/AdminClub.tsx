import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "@/lib/router-compat";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  ArrowRight,
  Download,
  Loader2,
  Plus,
  RefreshCcw,
  Search,
  Sparkles,
  UserMinus,
  UserPlus,
} from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { resetFittingForEmail } from "@/lib/virtualTryOn.functions";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import type { Tables } from "@/integrations/supabase/types";

type Member = Tables<"newsletter_subscribers">;

const SOURCE_LABELS: Record<string, string> = {
  popup: "חלון צף באתר",
  footer: "תחתית האתר",
  checkout: "דף תשלום",
  gift_card: "קניית גיפטקארד",
  admin: "נוספה ידנית בניהול",
};

const sourceLabel = (s: string | null) => (s && SOURCE_LABELS[s]) || s || "—";

const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("he-IL") : "—";

const AdminClub = () => {
  const navigate = useNavigate();
  const { user, loading: authBaseLoading } = useAuth();
  const { isAdmin, checking: roleChecking } = useIsAdmin(user?.id);
  const authLoading = authBaseLoading || roleChecking;

  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [toRemove, setToRemove] = useState<Member | null>(null);
  const [removing, setRemoving] = useState(false);
  const resetFittingFn = useServerFn(resetFittingForEmail);
  const [resetting, setResetting] = useState<string | null>(null);

  const resetFitting = async (m: Member) => {
    setResetting(m.id);
    try {
      const { cleared } = await resetFittingFn({ data: { email: m.email } });
      toast({ title: cleared ? `המדידה של ${m.email} אופסה — אפשר למדוד שוב היום` : `ל־${m.email} אין מדידה שנוצלה היום` });
    } catch {
      toast({ title: "לא ניתן לאפס את המדידה", description: "נסי שוב בעוד רגע", variant: "destructive" });
    } finally {
      setResetting(null);
    }
  };

  const load = async () => {
    const { data, error } = await supabase
      .from("newsletter_subscribers")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      toast({
        title: "שגיאה בטעינה",
        description: error.message,
        variant: "destructive",
      });
      return;
    }
    setMembers(data ?? []);
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user || !isAdmin) {
      setLoading(false);
      return;
    }
    (async () => {
      await load();
      setLoading(false);
    })();
  }, [authLoading, user, isAdmin]);

  const active = useMemo(
    () => members.filter((m) => !m.unsubscribed_at),
    [members],
  );
  const gone = useMemo(
    () => members.filter((m) => m.unsubscribed_at),
    [members],
  );

  const daysAgo = (iso: string) =>
    (Date.now() - new Date(iso).getTime()) / 86_400_000;

  const last7 = active.filter((m) => daysAgo(m.created_at) <= 7).length;
  const last30 = active.filter((m) => daysAgo(m.created_at) <= 30).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? members.filter((m) => m.email.toLowerCase().includes(q))
      : members;
    return [...list].sort((a, b) => {
      // active first, then newest
      if (!!a.unsubscribed_at !== !!b.unsubscribed_at) {
        return a.unsubscribed_at ? 1 : -1;
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [members, search]);

  const addMember = async () => {
    const email = newEmail.trim().toLowerCase();
    if (!email || !email.includes("@") || !email.includes(".")) {
      toast({ title: "מייל לא תקין", description: "בדקי את הכתובת ונסי שוב" });
      return;
    }
    setAdding(true);
    const { error } = await supabase
      .from("newsletter_subscribers")
      .upsert(
        { email, source: "admin", unsubscribed_at: null },
        { onConflict: "email" },
      );
    setAdding(false);
    if (error) {
      toast({
        title: "לא ניתן היה להוסיף",
        description: error.message,
        variant: "destructive",
      });
      return;
    }
    toast({ title: `${email} נוספה למועדון ✨` });
    setNewEmail("");
    load();
  };

  const restore = async (m: Member) => {
    setBusy(m.id);
    const { error } = await supabase
      .from("newsletter_subscribers")
      .update({ unsubscribed_at: null, updated_at: new Date().toISOString() })
      .eq("id", m.id);
    setBusy(null);
    if (error) {
      toast({
        title: "שגיאה",
        description: error.message,
        variant: "destructive",
      });
      return;
    }
    toast({ title: `${m.email} חזרה למועדון` });
    load();
  };

  const confirmRemove = async () => {
    if (!toRemove) return;
    setRemoving(true);
    const { error } = await supabase
      .from("newsletter_subscribers")
      .update({ unsubscribed_at: new Date().toISOString() })
      .eq("id", toRemove.id);
    setRemoving(false);
    setToRemove(null);
    if (error) {
      toast({
        title: "שגיאה",
        description: error.message,
        variant: "destructive",
      });
      return;
    }
    toast({ title: `${toRemove.email} הוסרה מהמועדון` });
    load();
  };

  const exportCsv = () => {
    const rows = [
      ["מייל", "סטטוס", "איך הצטרפה", "תאריך הצטרפות", "תאריך יציאה"],
      ...members.map((m) => [
        m.email,
        m.unsubscribed_at ? "לא במועדון" : "חברה במועדון",
        sourceLabel(m.source),
        fmtDate(m.created_at),
        fmtDate(m.unsubscribed_at),
      ]),
    ];
    const csv = "\uFEFF" + rows.map((r) => r.map((c) => { const v = /^[=+\-@\t\r]/.test(String(c ?? "")) ? `'${c}` : String(c ?? ""); return `"${v.replace(/"/g, '""')}"`; }).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "chaverot-moedon.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  if (!user) return <Navigate to="/admin/login" replace />;

  if (!isAdmin) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center bg-background p-4 gap-4"
        dir="rtl"
      >
        <h1 className="text-2xl font-bold">אין הרשאת גישה</h1>
        <Button onClick={() => navigate("/")}>חזרה</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-6 px-4" dir="rtl">
      <div className="container max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <h1 className="text-3xl font-heading font-bold text-gradient-gold flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-gold" />
            חברות מועדון
          </h1>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={exportCsv}>
              <Download className="h-4 w-4 ml-1" />
              הורדת רשימה
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/admin")}>
              דשבורד
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/")}>
              <ArrowRight className="h-4 w-4 ml-1" />
              לאתר
            </Button>
          </div>
        </div>

        <p className="text-sm text-muted-foreground mb-4">
          חברת מועדון מקבלת 10% הנחה בקופה. ההנחה ניתנת רק למי שמחוברת
          לחשבון עם מייל מאומת — הרשימה כאן היא רשימת המיילים של החברות.
        </p>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          <Card className="p-4 border-gold/30 bg-gradient-parchment">
            <p className="text-xs text-muted-foreground">חברות פעילות</p>
            <p className="text-2xl font-bold">{active.length}</p>
          </Card>
          <Card className="p-4 border-gold/30 bg-gradient-parchment">
            <p className="text-xs text-muted-foreground">הצטרפו ב־7 ימים</p>
            <p className="text-2xl font-bold">{last7}</p>
          </Card>
          <Card className="p-4 border-gold/30 bg-gradient-parchment">
            <p className="text-xs text-muted-foreground">הצטרפו ב־30 ימים</p>
            <p className="text-2xl font-bold">{last30}</p>
          </Card>
          <Card className="p-4 border-gold/30 bg-gradient-parchment">
            <p className="text-xs text-muted-foreground">יצאו מהמועדון</p>
            <p className="text-2xl font-bold">{gone.length}</p>
          </Card>
        </div>

        <Card className="p-4 border-gold/30 mb-4">
          <div className="flex flex-wrap gap-2 items-center">
            <UserPlus className="h-4 w-4 text-gold" />
            <Input
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="הוספת חברה ידנית — מייל"
              dir="ltr"
              className="flex-1 min-w-48 text-right"
              onKeyDown={(e) => e.key === "Enter" && addMember()}
            />
            <Button
              size="sm"
              onClick={addMember}
              disabled={adding}
              className="bg-gradient-gold text-black font-bold"
            >
              {adding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4 ml-1" />
              )}
              הוספה
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            משמש כשלקוחה ביקשה להצטרף בוואטסאפ או בטלפון. היא תזוהה כחברת
            מועדון רק אחרי שתתחבר לחשבון עם המייל הזה.
          </p>
        </Card>

        <div className="relative mb-3">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="חיפוש לפי מייל"
            dir="ltr"
            className="pr-9 text-right"
          />
        </div>

        {filtered.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground border-gold/30">
            {members.length === 0
              ? "עדיין אין חברות מועדון."
              : "לא נמצאו תוצאות לחיפוש."}
          </Card>
        ) : (
          <>
            {/* Phone: one card per member */}
            <div className="space-y-3 md:hidden">
              {filtered.map((m) => (
                <Card key={m.id} className="p-4 border-gold/30">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <p dir="ltr" className="text-right font-medium break-all">
                      {m.email}
                    </p>
                    {m.unsubscribed_at ? (
                      <Badge variant="outline" className="shrink-0">
                        לא במועדון
                      </Badge>
                    ) : (
                      <Badge className="bg-gradient-gold text-black shrink-0">
                        חברה
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">
                    {sourceLabel(m.source)} · הצטרפה {fmtDate(m.created_at)}
                    {m.unsubscribed_at && ` · יצאה ${fmtDate(m.unsubscribed_at)}`}
                  </p>
                  {m.unsubscribed_at ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      disabled={busy === m.id}
                      onClick={() => restore(m)}
                    >
                      {busy === m.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <UserPlus className="h-4 w-4 ml-1" />
                      )}
                      החזרה למועדון
                    </Button>
                  ) : (
                    <div className="space-y-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full"
                        disabled={resetting === m.id}
                        onClick={() => resetFitting(m)}
                      >
                        {resetting === m.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4 ml-1" />}
                        איפוס מדידה
                      </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full text-red-600 border-red-600/40 hover:text-red-700"
                      onClick={() => setToRemove(m)}
                    >
                      <UserMinus className="h-4 w-4 ml-1" />
                      הסרה מהמועדון
                    </Button>
                    </div>
                  )}
                </Card>
              ))}
            </div>

            {/* Desktop: table */}
            <Card className="border-gold/30 overflow-hidden hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>מייל</TableHead>
                    <TableHead>סטטוס</TableHead>
                    <TableHead>איך הצטרפה</TableHead>
                    <TableHead>הצטרפה</TableHead>
                    <TableHead>יציאה</TableHead>
                    <TableHead className="text-left">פעולה</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell dir="ltr" className="text-right font-medium">
                        {m.email}
                      </TableCell>
                      <TableCell>
                        {m.unsubscribed_at ? (
                          <Badge variant="outline">לא במועדון</Badge>
                        ) : (
                          <Badge className="bg-gradient-gold text-black">
                            חברה
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {sourceLabel(m.source)}
                      </TableCell>
                      <TableCell className="text-sm">
                        {fmtDate(m.created_at)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {fmtDate(m.unsubscribed_at)}
                      </TableCell>
                      <TableCell className="text-left">
                        {m.unsubscribed_at ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy === m.id}
                            onClick={() => restore(m)}
                          >
                            {busy === m.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <UserPlus className="h-4 w-4 ml-1" />
                            )}
                            החזרה
                          </Button>
                        ) : (
                          <div className="flex justify-end gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={resetting === m.id}
                              onClick={() => resetFitting(m)}
                            >
                              {resetting === m.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4 ml-1" />}
                              איפוס מדידה
                            </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => setToRemove(m)}
                          >
                            <UserMinus className="h-4 w-4 ml-1" />
                            הסרה
                          </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </>
        )}
      </div>

      <AlertDialog open={!!toRemove} onOpenChange={(o) => !o && setToRemove(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>להסיר מהמועדון?</AlertDialogTitle>
            <AlertDialogDescription>
              {toRemove?.email} תאבד את 10% הנחה. אפשר להחזיר אותה בכל רגע.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRemove} disabled={removing}>
              {removing ? "מסירה..." : "הסרה"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminClub;
