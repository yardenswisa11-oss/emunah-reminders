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
  imageBase64?: string;
  imageFilename?: string;
  imagePreview?: string;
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
      navigate("/admin/login");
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
          imageUrl: form.imageBase64 ? undefined : (form.imageUrl || undefined),
          imageBase64: form.imageBase64,
          imageFilename: form.imageFilename,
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

        <Tabs defaultValue="products" onValueChange={(v) => {
          if (v === "inventory" && inventory.length === 0) loadInventory();
          if (v === "orders" && orders.length === 0) loadOrders();
        }}>
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="products">
              <ShoppingBag className="h-4 w-4 ml-1" /> מוצרים
            </TabsTrigger>
            <TabsTrigger value="inventory">
              <Package className="h-4 w-4 ml-1" /> מלאי
            </TabsTrigger>
            <TabsTrigger value="orders">
              <CheckCircle2 className="h-4 w-4 ml-1" /> הזמנות
            </TabsTrigger>
          </TabsList>

          {/* PRODUCTS TAB */}
          <TabsContent value="products">
            <Card className="p-5 mb-6 border-gold/30 bg-gradient-parchment">
              <h2 className="text-xl font-heading font-bold text-foreground mb-4">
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
                    <Label>תמונת המוצר</Label>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 5 * 1024 * 1024) {
                          toast({ title: "התמונה גדולה מדי (מקס׳ 5MB)", variant: "destructive" });
                          return;
                        }
                        const reader = new FileReader();
                        reader.onload = () => {
                          const result = reader.result as string;
                          const base64 = result.split(",")[1];
                          setForm((f) => ({
                            ...f,
                            imageBase64: base64,
                            imageFilename: file.name,
                            imagePreview: result,
                            imageUrl: "",
                          }));
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                    <Input
                      type="url"
                      className="mt-2"
                      value={form.imageUrl}
                      onChange={(e) => setForm({ ...form, imageUrl: e.target.value, imageBase64: undefined, imagePreview: undefined })}
                      placeholder="או הדביקי קישור לתמונה..."
                    />
                    {(form.imagePreview || form.imageUrl) && (
                      <img
                        src={form.imagePreview || form.imageUrl}
                        alt="תצוגה מקדימה"
                        className="mt-2 w-24 h-24 object-cover rounded border border-gold/30"
                      />
                    )}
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
                      <img src={p.image.src} alt={p.title} className="w-20 h-20 object-cover rounded" />
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-foreground truncate">{p.title}</h3>
                      <p className="text-sm text-gold font-semibold">₪{p.variants[0]?.price ?? "—"}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.status === "active" ? "פעיל" : "טיוטה"}
                      </p>
                      <div className="flex gap-2 mt-2">
                        <Button size="sm" variant="outline" onClick={() => startEdit(p)}>
                          <Pencil className="h-3 w-3 ml-1" /> ערוך
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => remove(p.id)}>
                          <Trash2 className="h-3 w-3 ml-1" /> מחק
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* INVENTORY TAB */}
          <TabsContent value="inventory">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-heading font-bold text-foreground">ניהול מלאי</h2>
              <Button size="sm" variant="outline" onClick={loadInventory} disabled={invLoading}>
                {invLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "רענן"}
              </Button>
            </div>
            {invLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-gold" /></div>
            ) : inventory.length === 0 ? (
              <Card className="p-8 text-center text-muted-foreground border-gold/30">אין מוצרים במלאי.</Card>
            ) : (
              <div className="space-y-2">
                {inventory.map((it) => (
                  <Card key={it.variant_id} className="p-3 border-gold/30 flex items-center gap-3 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-foreground truncate">{it.product_title}</p>
                      {it.variant_title !== "Default Title" && (
                        <p className="text-xs text-muted-foreground">{it.variant_title}</p>
                      )}
                      <p className="text-xs text-gold">₪{it.price}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Label className="text-xs">כמות:</Label>
                      <Input
                        type="number"
                        className="w-24 h-9"
                        value={invDraft[it.variant_id] ?? ""}
                        onChange={(e) => setInvDraft({ ...invDraft, [it.variant_id]: e.target.value })}
                      />
                      <Button
                        size="sm"
                        onClick={() => saveInventory(it.variant_id)}
                        disabled={invBusy === it.variant_id}
                      >
                        {invBusy === it.variant_id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* ORDERS TAB */}
          <TabsContent value="orders">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-heading font-bold text-foreground">הזמנות</h2>
              <Button size="sm" variant="outline" onClick={loadOrders} disabled={ordersLoading}>
                {ordersLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "רענן"}
              </Button>
            </div>
            {ordersLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-gold" /></div>
            ) : orders.length === 0 ? (
              <Card className="p-8 text-center text-muted-foreground border-gold/30">עדיין לא התקבלו הזמנות.</Card>
            ) : (
              <div className="space-y-3">
                {orders.map((o) => {
                  const customerName = o.customer ? `${o.customer.first_name ?? ""} ${o.customer.last_name ?? ""}`.trim() : "—";
                  const fulfilled = o.fulfillment_status === "fulfilled";
                  return (
                    <Card key={o.id} className="p-4 border-gold/30">
                      <div className="flex justify-between items-start gap-2 flex-wrap mb-2">
                        <div>
                          <p className="font-bold text-foreground">{o.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(o.created_at).toLocaleString("he-IL")}
                          </p>
                          <p className="text-sm text-foreground">{customerName} {o.customer?.email && `· ${o.customer.email}`}</p>
                          {o.shipping_address && (
                            <p className="text-xs text-muted-foreground">
                              📍 {o.shipping_address.address1}, {o.shipping_address.city} {o.shipping_address.phone && `· ${o.shipping_address.phone}`}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <p className="font-bold text-gold">₪{o.total_price}</p>
                          <div className="flex gap-1">
                            <Badge variant={o.financial_status === "paid" ? "default" : "outline"}>
                              {o.financial_status === "paid" ? "שולם" : o.financial_status}
                            </Badge>
                            <Badge variant={fulfilled ? "default" : "outline"}>
                              {fulfilled ? "נשלח" : "ממתין למשלוח"}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <div className="text-sm text-foreground border-t border-gold/20 pt-2">
                        {o.line_items.map((li, i) => (
                          <p key={i}>• {li.title} {li.variant_title && li.variant_title !== "Default Title" && `(${li.variant_title})`} × {li.quantity}</p>
                        ))}
                      </div>
                      {!fulfilled && (
                        <Button
                          size="sm"
                          className="mt-3"
                          onClick={() => fulfillOrder(o.id)}
                          disabled={fulfillBusy === o.id}
                        >
                          {fulfillBusy === o.id ? <Loader2 className="h-3 w-3 animate-spin ml-1" /> : <CheckCircle2 className="h-3 w-3 ml-1" />}
                          סמן כנשלח
                        </Button>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminProducts;
