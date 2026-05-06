import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Plus, Trash2, Pencil, X, ArrowRight, Package, ShoppingBag, Save, CheckCircle2 } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";

interface ShopifyAdminProduct {
  id: number;
  title: string;
  body_html: string;
  status: string;
  image?: { src: string } | null;
  variants: Array<{ id: number; price: string }>;
}

interface FormState {
  id?: string;
  title: string;
  description: string;
  price: string;
  imageUrl: string;
}

interface InventoryItem {
  product_id: number;
  product_title: string;
  variant_id: number;
  variant_title: string;
  price: string;
  available: number | null;
}

interface ShopifyOrder {
  id: number;
  name: string;
  created_at: string;
  financial_status: string;
  fulfillment_status: string | null;
  total_price: string;
  currency: string;
  customer?: { first_name?: string; last_name?: string; email?: string } | null;
  line_items: Array<{ title: string; quantity: number; variant_title?: string | null }>;
  shipping_address?: { address1?: string; city?: string; phone?: string } | null;
}

const empty: FormState = { title: "", description: "", price: "", imageUrl: "" };

const AdminProducts = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<ShopifyAdminProduct[]>([]);
  const [form, setForm] = useState<FormState>(empty);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [invDraft, setInvDraft] = useState<Record<number, string>>({});
  const [invBusy, setInvBusy] = useState<number | null>(null);
  const [orders, setOrders] = useState<ShopifyOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [invLoading, setInvLoading] = useState(false);
  const [fulfillBusy, setFulfillBusy] = useState<number | null>(null);

  const callFn = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke("shopify-admin", { body });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    return data;
  };

  const refresh = async () => {
    try {
      const data = await callFn({ action: "list" });
      setProducts(data?.products ?? []);
    } catch (e) {
      toast({ title: "שגיאה בטעינת מוצרים", description: (e as Error).message, variant: "destructive" });
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/auth");
      return;
    }
    (async () => {
      const { data: roleRow } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      if (!roleRow) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }
      setIsAdmin(true);
      await refresh();
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast({ title: "שם מוצר חסר", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      await callFn({
        action: editing ? "update" : "create",
        product: {
          id: form.id,
          title: form.title,
          description: form.description,
          price: form.price || "0.00",
          imageUrl: form.imageUrl || undefined,
          status: "active",
        },
      });
      toast({ title: editing ? "המוצר עודכן ✨" : "המוצר נוסף ✨" });
      setForm(empty);
      setEditing(false);
      await refresh();
    } catch (e) {
      toast({ title: "שגיאה", description: (e as Error).message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (p: ShopifyAdminProduct) => {
    setForm({
      id: String(p.id),
      title: p.title,
      description: p.body_html.replace(/<[^>]+>/g, ""),
      price: p.variants[0]?.price ?? "",
      imageUrl: p.image?.src ?? "",
    });
    setEditing(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async (id: number) => {
    if (!confirm("למחוק את המוצר?")) return;
    try {
      await callFn({ action: "delete", id });
      toast({ title: "המוצר נמחק" });
      await refresh();
    } catch (e) {
      toast({ title: "שגיאה במחיקה", description: (e as Error).message, variant: "destructive" });
    }
  };

  const loadInventory = async () => {
    setInvLoading(true);
    try {
      const data = await callFn({ action: "inventory" });
      setInventory(data?.items ?? []);
      const draft: Record<number, string> = {};
      (data?.items ?? []).forEach((it: InventoryItem) => {
        draft[it.variant_id] = it.available?.toString() ?? "0";
      });
      setInvDraft(draft);
    } catch (e) {
      toast({ title: "שגיאה בטעינת מלאי", description: (e as Error).message, variant: "destructive" });
    } finally {
      setInvLoading(false);
    }
  };

  const saveInventory = async (variantId: number) => {
    setInvBusy(variantId);
    try {
      await callFn({
        action: "update_inventory",
        variant_id: variantId,
        available: Number(invDraft[variantId] ?? 0),
      });
      toast({ title: "המלאי עודכן ✨" });
      await loadInventory();
    } catch (e) {
      toast({ title: "שגיאה בעדכון מלאי", description: (e as Error).message, variant: "destructive" });
    } finally {
      setInvBusy(null);
    }
  };

  const loadOrders = async () => {
    setOrdersLoading(true);
    try {
      const data = await callFn({ action: "orders", status: "any" });
      setOrders(data?.orders ?? []);
    } catch (e) {
      toast({ title: "שגיאה בטעינת הזמנות", description: (e as Error).message, variant: "destructive" });
    } finally {
      setOrdersLoading(false);
    }
  };

  const fulfillOrder = async (orderId: number) => {
    setFulfillBusy(orderId);
    try {
      await callFn({ action: "fulfill_order", order_id: orderId });
      toast({ title: "ההזמנה סומנה כנשלחה ✨" });
      await loadOrders();
    } catch (e) {
      toast({ title: "שגיאה בסימון משלוח", description: (e as Error).message, variant: "destructive" });
    } finally {
      setFulfillBusy(null);
    }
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
        <h1 className="text-2xl font-bold text-foreground">אין הרשאת גישה</h1>
        <Button onClick={() => navigate("/")}>חזרה לעמוד הבית</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-6 px-4" dir="rtl">
      <div className="container max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-heading font-bold text-gradient-gold">
            ניהול כיסויי ראש
          </h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/admin")}>
              דשבורד
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/")}>
              <ArrowRight className="h-4 w-4 ml-1" />
              לאתר
            </Button>
          </div>
        </div>

        {/* Form */}
        <Card className="p-5 mb-6 border-gold/30 bg-gradient-parchment">
          <h2 className="text-xl font-heading font-bold text-secondary mb-4">
            {editing ? "עריכת מוצר" : "הוספת מוצר חדש"}
          </h2>
          <form onSubmit={submit} className="space-y-3">
            <div>
              <Label>שם המוצר *</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="לדוגמה: מטפחת משי פרחונית"
                required
              />
            </div>
            <div>
              <Label>תיאור</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="תיאור המוצר, חומר, מידות..."
                rows={3}
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label>מחיר (₪)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="129.00"
                />
              </div>
              <div>
                <Label>קישור לתמונה</Label>
                <Input
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https://..."
                />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : <Plus className="h-4 w-4 ml-1" />}
                {editing ? "עדכן מוצר" : "הוסף מוצר"}
              </Button>
              {editing && (
                <Button type="button" variant="outline" onClick={() => { setForm(empty); setEditing(false); }}>
                  <X className="h-4 w-4 ml-1" />
                  ביטול
                </Button>
              )}
            </div>
          </form>
        </Card>

        {/* List */}
        <h2 className="text-xl font-heading font-bold text-foreground mb-4">
          מוצרים בחנות ({products.length})
        </h2>
        {products.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground border-gold/30">
            עדיין אין מוצרים. הוסיפי מוצר חדש מעלה.
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {products.map((p) => (
              <Card key={p.id} className="p-4 border-gold/30 flex gap-3">
                {p.image?.src && (
                  <img
                    src={p.image.src}
                    alt={p.title}
                    className="w-20 h-20 object-cover rounded"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-foreground truncate">{p.title}</h3>
                  <p className="text-sm text-gold font-semibold">
                    ₪{p.variants[0]?.price ?? "—"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {p.status === "active" ? "פעיל" : "טיוטה"}
                  </p>
                  <div className="flex gap-2 mt-2">
                    <Button size="sm" variant="outline" onClick={() => startEdit(p)}>
                      <Pencil className="h-3 w-3 ml-1" />
                      ערוך
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => remove(p.id)}>
                      <Trash2 className="h-3 w-3 ml-1" />
                      מחק
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminProducts;
