import { useEffect, useState } from "react";
import { useNavigate, Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, ArrowRight, Package, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "@/hooks/use-toast";

type Order = {
  id: string;
  order_number: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  shipping_address: any;
  subtotal: number;
  shipping: number;
  total: number;
  delivery_preference: string | null;
  payment_status: string;
  fulfillment_status: string;
  tranzila_transaction_id: string | null;
  notes: string | null;
  created_at: string;
  order_items: Array<{
    title: string;
    variant_title: string | null;
    price: number;
    quantity: number;
    image_url: string | null;
  }>;
};

const FULFILL_LABELS: Record<string, string> = {
  unfulfilled: "ממתינה",
  shipped: "נשלחה",
  delivered: "נמסרה",
  cancelled: "מבוטלת",
};
const PAY_LABELS: Record<string, string> = {
  pending: "בהמתנה",
  paid: "שולמה",
  failed: "נכשלה",
  refunded: "הוחזרה",
};

const AdminOrders = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState<string | null>(null);

  const refresh = async () => {
    const { data, error } = await supabase
      .from("orders")
      .select(
        "*, order_items(title, variant_title, price, quantity, image_url)"
      )
      .order("created_at", { ascending: false });
    if (error) {
      toast({ title: "שגיאה בטעינה", description: error.message, variant: "destructive" });
      return;
    }
    setOrders((data as any[]) || []);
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

  const updateStatus = async (id: string, field: "payment_status" | "fulfillment_status", value: string) => {
    if (savingOrder) return;
    if (field === "payment_status" && value === "paid" &&
      !window.confirm("האם התשלום התקבל בפועל? סימון ההזמנה כשולמה יכלול אותה בחישוב עמלת המשפיענית, אם היא משויכת אליה.")) return;
    setSavingOrder(id);
    const patch: any = { [field]: value };
    const { data, error } = await supabase.from("orders").update(patch).eq("id", id).select("id").single();
    setSavingOrder(null);
    if (error || !data) {
      toast({ title: "שגיאה", description: error?.message ?? "ההזמנה לא עודכנה", variant: "destructive" });
      return;
    }
    toast({ title: value === "paid" && field === "payment_status" ? "ההזמנה סומנה כשולמה — סיכום העמלות עודכן" : "עודכן" });
    refresh();
  };

  const filtered = orders.filter((o) => {
    if (filter === "all") return true;
    if (filter === "pending") return o.payment_status === "pending";
    if (filter === "paid_unfulfilled")
      return o.payment_status === "paid" && o.fulfillment_status === "unfulfilled";
    if (filter === "shipped") return o.fulfillment_status === "shipped";
    return true;
  });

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

  return (
    <div className="min-h-screen bg-background py-6 px-4" dir="rtl">
      <div className="container max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <h1 className="text-3xl font-heading font-bold text-gradient-gold">הזמנות</h1>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/affiliates">משפיעניות ועמלות</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/products">מוצרים</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/gift-cards">גיפטקארדים</Link>
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/admin")}>
              דשבורד
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/")}>
              <ArrowRight className="h-4 w-4 ml-1" /> לאתר
            </Button>
          </div>
        </div>

        <p className="text-sm text-muted-foreground mb-4">לאחר קבלת התשלום בקישור ששלחת בווטסאפ, סמני את ההזמנה כשולמה. הזמנות המשויכות לטוהר נכללות אוטומטית בעמלה של 5% לאחר הנחות וללא משלוח; הסיכום מופיע ב״משפיעניות ועמלות״.</p>
        <div className="mb-4 flex items-center gap-3">
          <span className="text-sm text-muted-foreground">סינון:</span>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">הכל ({orders.length})</SelectItem>
              <SelectItem value="pending">בהמתנה לתשלום</SelectItem>
              <SelectItem value="paid_unfulfilled">שולמו - לשלוח</SelectItem>
              <SelectItem value="shipped">נשלחו</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {filtered.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground border-gold/30">
            אין הזמנות להצגה.
          </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map((o) => {
              const open = expanded === o.id;
              return (
                <Card key={o.id} className="border-gold/30 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpanded(open ? null : o.id)}
                    className="w-full text-right p-4 flex items-center justify-between hover:bg-gold/5 transition"
                  >
                    <div className="flex items-center gap-3">
                      <Package className="h-5 w-5 text-gold" />
                      <div>
                        <div className="font-bold">הזמנה #{o.order_number}</div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(o.created_at).toLocaleString("he-IL")} · {o.customer_name}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant={o.payment_status === "paid" ? "default" : "secondary"}>
                        {PAY_LABELS[o.payment_status]}
                      </Badge>
                      <Badge variant={o.fulfillment_status === "shipped" ? "default" : "outline"}>
                        {FULFILL_LABELS[o.fulfillment_status]}
                      </Badge>
                      <span className="font-bold text-gold">₪{Number(o.total).toFixed(0)}</span>
                      {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </div>
                  </button>

                  {o.payment_status === "pending" && o.fulfillment_status !== "cancelled" && (
                    <div className="px-4 pb-3">
                      <Button size="sm" disabled={savingOrder !== null}
                        aria-label={`סימון כשולמה — הזמנה #${o.order_number}`}
                        onClick={() => void updateStatus(o.id, "payment_status", "paid")}>
                        {savingOrder === o.id ? <Loader2 className="h-4 w-4 animate-spin ml-2" /> : null}
                        התשלום התקבל — סמני כשולמה
                      </Button>
                    </div>
                  )}

                  {open && (
                    <div className="border-t border-gold/20 p-4 space-y-4 bg-secondary/10">
                      <div className="grid sm:grid-cols-2 gap-4 text-sm">
                        <div>
                          <h4 className="font-bold mb-1">פרטי לקוח</h4>
                          <p>{o.customer_name}</p>
                          <p className="text-muted-foreground">{o.customer_email}</p>
                          {o.customer_phone && <p className="text-muted-foreground">{o.customer_phone}</p>}
                        </div>
                        <div>
                          <h4 className="font-bold mb-1">כתובת למשלוח</h4>
                          <p>{o.shipping_address?.address}</p>
                          <p>{o.shipping_address?.city} {o.shipping_address?.zip}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            שיטה: שליח עד הבית
                          </p>
                        </div>
                      </div>

                      <div>
                        <h4 className="font-bold mb-2 text-sm">פריטים</h4>
                        <div className="space-y-2">
                          {o.order_items.map((it, idx) => (
                            <div key={idx} className="flex items-center gap-2 text-sm bg-background rounded-md p-2">
                              {it.image_url && (
                                <img src={it.image_url} alt={it.title} className="w-12 h-12 rounded-sm object-cover" />
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold truncate">{it.title}</p>
                                {it.variant_title && it.variant_title !== "ברירת מחדל" && (
                                  <p className="text-xs text-muted-foreground">{it.variant_title}</p>
                                )}
                              </div>
                              <p className="text-muted-foreground">{it.quantity} × ₪{Number(it.price).toFixed(0)}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="text-sm space-y-1 border-t border-gold/20 pt-3">
                        <div className="flex justify-between"><span>סכום ביניים</span><span>₪{Number(o.subtotal).toFixed(0)}</span></div>
                        <div className="flex justify-between"><span>משלוח</span><span>₪{Number(o.shipping).toFixed(0)}</span></div>
                        <div className="flex justify-between font-bold text-gold pt-1"><span>סה"כ</span><span>₪{Number(o.total).toFixed(0)}</span></div>
                      </div>

                      {o.tranzila_transaction_id && (
                        <p className="text-xs text-muted-foreground">מזהה עסקה: {o.tranzila_transaction_id}</p>
                      )}

                      <div className="grid sm:grid-cols-2 gap-3 pt-2">
                        <div>
                          <label className="text-xs text-muted-foreground block mb-1">סטטוס תשלום</label>
                          <Select
                            value={o.payment_status}
                            disabled={savingOrder !== null}
                            onValueChange={(v) => updateStatus(o.id, "payment_status", v)}
                          >
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">בהמתנה</SelectItem>
                              <SelectItem value="paid">שולמה</SelectItem>
                              <SelectItem value="failed">נכשלה</SelectItem>
                              <SelectItem value="refunded">הוחזרה</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <label className="text-xs text-muted-foreground block mb-1">סטטוס משלוח</label>
                          <Select
                            value={o.fulfillment_status}
                            disabled={savingOrder !== null}
                            onValueChange={(v) => updateStatus(o.id, "fulfillment_status", v)}
                          >
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="unfulfilled">ממתינה</SelectItem>
                              <SelectItem value="shipped">נשלחה</SelectItem>
                              <SelectItem value="delivered">נמסרה</SelectItem>
                              <SelectItem value="cancelled">מבוטלת</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminOrders;
