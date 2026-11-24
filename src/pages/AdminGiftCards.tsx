import { useEffect, useState } from "react";
import { useNavigate, Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, ArrowRight, Gift, Check, Send, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import type { Tables } from "@/integrations/supabase/types";

type GiftCardRow = Tables<"gift_cards">;

const STATUS_LABELS: Record<string, string> = {
  pending: "ממתין לתשלום",
  active: "פעיל",
  redeemed: "מומש במלואו",
  cancelled: "בוטל",
};

const AdminGiftCards = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [cards, setCards] = useState<GiftCardRow[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = async () => {
    const { data, error } = await supabase
      .from("gift_cards")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      toast({ title: "שגיאה בטעינה", description: error.message, variant: "destructive" });
      return;
    }
    setCards(data ?? []);
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/admin/login");
      return;
    }
    (async () => {
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      if (!data) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }
      setIsAdmin(true);
      await refresh();
      setLoading(false);
    })();
  }, [authLoading, user, navigate]);

  const run = async (gc: GiftCardRow, action: "activate" | "resend" | "cancel") => {
    if (action === "activate" && !confirm(`לאשר שהתקבל תשלום של ₪${Number(gc.amount)} ולשלוח את הגיפטקארד ל-${gc.recipient_email}?`)) return;
    if (action === "cancel" && !confirm("לבטל את הבקשה?")) return;
    setBusy(gc.id);
    const { data, error } = await supabase.functions.invoke("activate-gift-card", {
      body: { gift_card_id: gc.id, action },
    });
    setBusy(null);
    if (error || !data?.ok) {
      toast({ title: "שגיאה", description: data?.error || error?.message, variant: "destructive" });
      return;
    }
    if (action === "cancel") toast({ title: "הבקשה בוטלה" });
    else if (data.emailed) toast({ title: "הגיפטקארד הופעל ונשלח במייל" });
    else toast({ title: "הגיפטקארד הופעל, אבל המייל לא נשלח", description: "נסי 'שלחי שוב'", variant: "destructive" });
    refresh();
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }
  if (!isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4 gap-4">
        <h1 className="text-2xl font-bold">אין הרשאת גישה</h1>
        <Button onClick={() => navigate("/")}>חזרה</Button>
      </div>
    );
  }

  const pending = cards.filter((c) => c.status === "pending");
  const others = cards.filter((c) => c.status !== "pending");

  const renderCard = (gc: GiftCardRow) => (
    <Card key={gc.id} className="border-gold/30 p-4 space-y-3">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <Gift className="h-5 w-5 text-gold shrink-0" />
          <div>
            <div className="font-bold">₪{Number(gc.amount).toFixed(0)} · לכבוד {gc.recipient_name}</div>
            <div className="text-xs text-muted-foreground">
              {new Date(gc.created_at).toLocaleString("he-IL")}
            </div>
          </div>
        </div>
        <Badge variant={gc.status === "active" ? "default" : gc.status === "pending" ? "secondary" : "outline"}>
          {STATUS_LABELS[gc.status] ?? gc.status}
        </Badge>
      </div>
      <div className="grid sm:grid-cols-2 gap-2 text-sm">
        <div>
          <p><span className="text-muted-foreground">מזמינה: </span>{gc.sender_name}</p>
          {gc.sender_phone && <p dir="ltr" className="text-right text-muted-foreground">{gc.sender_phone}</p>}
          {gc.sender_email && <p className="text-muted-foreground">{gc.sender_email}</p>}
        </div>
        <div>
          <p><span className="text-muted-foreground">נמענת: </span>{gc.recipient_email}</p>
          {gc.delivery_date && <p className="text-muted-foreground">תאריך מבוקש: {new Date(gc.delivery_date).toLocaleDateString("he-IL")}</p>}
          {gc.status !== "pending" && (
            <p className="text-muted-foreground">קוד: <span dir="ltr" className="font-mono">{gc.code}</span> · יתרה ₪{Number(gc.balance).toFixed(0)}</p>
          )}
        </div>
      </div>
      {gc.message && <p className="text-sm italic text-muted-foreground">"{gc.message}"</p>}
      <div className="flex gap-2 flex-wrap">
        {gc.status === "pending" && (
          <>
            <Button size="sm" disabled={busy === gc.id} onClick={() => run(gc, "activate")} className="bg-gradient-gold text-black font-bold">
              {busy === gc.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4 ml-1" />}
              התקבל תשלום — הפעילי ושלחי
            </Button>
            <Button size="sm" variant="outline" disabled={busy === gc.id} onClick={() => run(gc, "cancel")}>
              <X className="h-4 w-4 ml-1" /> ביטול
            </Button>
          </>
        )}
        {gc.status === "active" && (
          <Button size="sm" variant="outline" disabled={busy === gc.id} onClick={() => run(gc, "resend")}>
            <Send className="h-4 w-4 ml-1" /> שלחי שוב במייל
          </Button>
        )}
      </div>
    </Card>
  );

  return (
    <div className="min-h-screen bg-background py-6 px-4" dir="rtl">
      <div className="container max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <h1 className="text-3xl font-heading font-bold text-gradient-gold">גיפטקארדים</h1>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/orders">הזמנות</Link>
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/admin")}>
              דשבורד
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/")}>
              <ArrowRight className="h-4 w-4 ml-1" /> לאתר
            </Button>
          </div>
        </div>

        <p className="text-sm text-muted-foreground mb-4">
          גיפטקארד חדש ממתין עד שתאשרי שהתקבל תשלום. רק אז הוא נשלח לנמענת ואפשר להשתמש בו בקופה.
        </p>

        <h2 className="font-bold mb-2">ממתינים לתשלום ({pending.length})</h2>
        <div className="space-y-3 mb-8">
          {pending.length === 0 ? (
            <Card className="p-6 text-center text-muted-foreground border-gold/30">אין בקשות ממתינות.</Card>
          ) : pending.map(renderCard)}
        </div>

        <h2 className="font-bold mb-2">כל השאר ({others.length})</h2>
        <div className="space-y-3">{others.map(renderCard)}</div>
      </div>
    </div>
  );
};

export default AdminGiftCards;
