import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "@/lib/router-compat";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { ArrowRight, Crown, ExternalLink, Info, Loader2, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import type { Tables } from "@/integrations/supabase/types";
import { GIVING_NAME, GIVING_PER_ORDER } from "@/lib/giving";

type Grant = Tables<"giving_grants">;
type Stats = {
  scarves_sold: number;
  paid_orders: number;
  amount_raised: number;
  amount_spent: number;
  scarves_granted: number;
  grants_count: number;
  brides_count: number;
};

const ils = (n: number) => `₪${Math.round(n * 100) / 100}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
const fmtDate = (d: string) => new Date(d).toLocaleDateString("he-IL");

const AdminGiving = () => {
  const navigate = useNavigate();
  const { user, loading: authBaseLoading } = useAuth();
  const { isAdmin, checking: roleChecking } = useIsAdmin(user?.id);
  const authLoading = authBaseLoading || roleChecking;

  const [stats, setStats] = useState<Stats | null>(null);
  const [pendingOrders, setPendingOrders] = useState(0);
  const [grants, setGrants] = useState<Grant[]>([]);
  const [loading, setLoading] = useState(true);

  const [date, setDate] = useState(today());
  const [count, setCount] = useState("1");
  const [brides, setBrides] = useState("1");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<Grant | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    const [s, g, p] = await Promise.all([
      supabase.rpc("giving_stats"),
      supabase.from("giving_grants").select("*").order("grant_date", { ascending: false }).order("created_at", { ascending: false }),
      supabase
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("payment_status", "pending")
        .neq("fulfillment_status", "cancelled"),
    ]);
    if (s.error || g.error) {
      toast({ title: "שגיאה בטעינה", description: (s.error || g.error)?.message, variant: "destructive" });
      return;
    }
    const row = s.data?.[0];
    setStats(
      row
        ? {
            scarves_sold: Number(row.scarves_sold),
            paid_orders: Number(row.paid_orders),
            amount_raised: Number(row.amount_raised),
            amount_spent: Number(row.amount_spent),
            scarves_granted: Number(row.scarves_granted),
            grants_count: Number(row.grants_count),
            brides_count: Number(row.brides_count),
          }
        : null,
    );
    setGrants(g.data ?? []);
    setPendingOrders(p.count ?? 0);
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

  const addGrant = async () => {
    const scarves = parseInt(count, 10);
    const spent = parseFloat(amount || "0");
    const bridesN = parseInt(brides, 10);
    if (!date) return toast({ title: "בחרי תאריך" });
    if (!Number.isFinite(scarves) || scarves < 0 || scarves > 1000)
      return toast({ title: "מספר מטפחות לא תקין" });
    if (!Number.isFinite(spent) || spent < 0 || spent > 1_000_000)
      return toast({ title: "סכום לא תקין" });
    if (!Number.isFinite(bridesN) || bridesN < 0 || bridesN > 1000)
      return toast({ title: "מספר כלות לא תקין" });
    if (scarves === 0 && spent === 0) return toast({ title: "יש למלא מספר מטפחות או סכום" });

    setSaving(true);
    const { error } = await supabase.from("giving_grants").insert({
      grant_date: date,
      scarves_count: scarves,
      brides_count: bridesN,
      amount_spent: spent,
      note: note.trim().slice(0, 500) || null,
    });
    setSaving(false);
    if (error) {
      toast({ title: "לא נשמר", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "ההענקה נרשמה 🤍" });
    setCount("1");
    setBrides("1");
    setAmount("");
    setNote("");
    setDate(today());
    load();
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    const { error } = await supabase.from("giving_grants").delete().eq("id", toDelete.id);
    setDeleting(false);
    setToDelete(null);
    if (error) {
      toast({ title: "שגיאה", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "הרישום נמחק" });
    load();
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
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4 gap-4" dir="rtl">
        <h1 className="text-2xl font-bold">אין הרשאת גישה</h1>
        <Button onClick={() => navigate("/")}>חזרה</Button>
      </div>
    );
  }

  const balance = (stats?.amount_raised ?? 0) - (stats?.amount_spent ?? 0);

  return (
    <div className="min-h-screen bg-background py-6 px-4" dir="rtl">
      <div className="container max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <h1 className="text-2xl md:text-3xl font-heading font-bold text-gradient-gold flex items-center gap-2">
            <Crown className="h-6 w-6 text-gold" />
            מיזם החסד — {GIVING_NAME}
          </h1>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={() => window.open("/giving", "_blank")}>
              <ExternalLink className="h-4 w-4 ml-1" />
              עמוד המיזם
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/admin/orders")}>
              הזמנות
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

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
          <Card className="p-4 border-gold/30 bg-gradient-parchment">
            <p className="text-xs text-muted-foreground">קניות ששולמו</p>
            <p className="text-2xl font-bold">{stats?.paid_orders ?? 0}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{stats?.scarves_sold ?? 0} פריטים בסך הכול</p>
          </Card>
          <Card className="p-4 border-gold/30 bg-gradient-parchment">
            <p className="text-xs text-muted-foreground">סכום שנצבר</p>
            <p className="text-2xl font-bold">{ils(stats?.amount_raised ?? 0)}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{GIVING_PER_ORDER} ₪ לכל קנייה</p>
          </Card>
          <Card className="p-4 border-gold/30 bg-gradient-parchment">
            <p className="text-xs text-muted-foreground">סכום שנוצל</p>
            <p className="text-2xl font-bold">{ils(stats?.amount_spent ?? 0)}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {balance >= 0 ? `נשאר לנצל ${ils(balance)}` : `נוצל ${ils(-balance)} מעבר לנצבר`}
            </p>
          </Card>
          <Card className="p-4 border-gold/30 bg-gradient-parchment">
            <p className="text-xs text-muted-foreground">מטפחות שהוענקו לכלות</p>
            <p className="text-2xl font-bold">{stats?.scarves_granted ?? 0}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">ל־{stats?.brides_count ?? 0} כלות · {stats?.grants_count ?? 0} הענקות</p>
          </Card>
        </div>

        <div className="flex items-start gap-2 text-xs text-muted-foreground mb-6">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-gold" />
          <p>
            המספר הכולל של הכלות מוצג לגולשות בעמוד המיזם (רק המספר, בלי שום פרט אחר).{" "}
            נספרת כל קנייה (לא משנה כמה פריטים יש בה) מבין ההזמנות שסימנת "שולמה" בניהול ההזמנות. הזמנה שתסמני כבוטלה, נכשלה או הוחזרה
            יורדת מהספירה אוטומטית.
            {pendingOrders > 0 && (
              <span className="font-semibold text-foreground">
                {" "}כרגע יש {pendingOrders} הזמנות שממתינות לתשלום — הן ייספרו אחרי שתסמני אותן כשולמו.
              </span>
            )}
          </p>
        </div>

        <Card className="p-4 md:p-5 border-gold/30 mb-6">
          <h2 className="font-bold mb-3 flex items-center gap-2">
            <Plus className="h-4 w-4 text-gold" />
            רישום הענקה לכלה
          </h2>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="g-date">תאריך</Label>
              <Input id="g-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="g-count">מספר מטפחות שהוענקו</Label>
              <Input id="g-count" type="number" min={0} max={1000} inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="g-brides">מספר כלות</Label>
              <Input id="g-brides" type="number" min={0} max={1000} inputMode="numeric" value={brides} onChange={(e) => setBrides(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="g-amount">סכום שנוצל (₪)</Label>
              <Input id="g-amount" type="number" min={0} step="0.01" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
            </div>
          </div>
          <div className="space-y-1 mt-3">
            <Label htmlFor="g-note">הערה פנימית (לא חובה)</Label>
            <Input
              id="g-note"
              value={note}
              maxLength={500}
              onChange={(e) => setNote(e.target.value)}
              placeholder="למשל: מטפחת דגם תהילה לשבע ברכות"
            />
            <p className="text-[11px] text-muted-foreground">
              לשמירה על פרטיות הכלות — לא לרשום כאן שם, טלפון או פרט מזהה.
            </p>
          </div>
          <Button onClick={addGrant} disabled={saving} className="mt-4 bg-gradient-gold text-black font-bold">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 ml-1" />}
            שמירה
          </Button>
        </Card>

        <h2 className="font-bold mb-3">היסטוריית הענקות</h2>
        {grants.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground border-gold/30">עדיין לא נרשמו הענקות.</Card>
        ) : (
          <div className="space-y-2">
            {grants.map((g) => (
              <Card key={g.id} className="p-4 border-gold/30 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">
                    {fmtDate(g.grant_date)} · {g.brides_count} כלות · {g.scarves_count} מטפחות · {ils(Number(g.amount_spent))}
                  </p>
                  {g.note && <p className="text-sm text-muted-foreground break-words">{g.note}</p>}
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="מחיקת רישום"
                  className="shrink-0 text-destructive hover:text-destructive"
                  onClick={() => setToDelete(g)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>למחוק את הרישום?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete && `${fmtDate(toDelete.grant_date)} · ${toDelete.scarves_count} מטפחות · ${ils(Number(toDelete.amount_spent))}`}
              . הסכום והמטפחות יורדו מהסיכום.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={deleting}>
              {deleting ? "מוחקת..." : "מחיקה"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminGiving;
