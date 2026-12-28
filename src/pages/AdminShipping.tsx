import { useEffect, useState } from "react";
import { useNavigate, Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Save, ArrowRight, Truck } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { DEFAULT_FREE_SHIPPING_THRESHOLD } from "@/lib/shipping";

const AdminShipping = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [id, setId] = useState<string | null>(null);
  const [flat, setFlat] = useState("25");
  const [threshold, setThreshold] = useState(String(DEFAULT_FREE_SHIPPING_THRESHOLD));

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
      const { data } = await supabase.from("shipping_settings").select("*").limit(1).maybeSingle();
      if (data) {
        setId(data.id);
        setFlat(String(data.flat_rate));
        setThreshold(data.free_shipping_threshold ? String(data.free_shipping_threshold) : "");
      }
      setLoading(false);
    })();
  }, [authLoading, user, navigate]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      flat_rate: Number(flat || 0),
      free_shipping_threshold: threshold ? Number(threshold) : null,
    };
    const { error } = id
      ? await supabase.from("shipping_settings").update(payload).eq("id", id)
      : await supabase.from("shipping_settings").insert(payload);
    setSaving(false);
    if (error) {
      toast({ title: "שגיאה", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "ההגדרות נשמרו ✨" });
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

  return (
    <div className="min-h-screen bg-background py-6 px-4" dir="rtl">
      <div className="container max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <h1 className="text-3xl font-heading font-bold text-gradient-gold flex items-center gap-2">
            <Truck className="h-7 w-7" /> הגדרות משלוח
          </h1>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm"><Link to="/admin/products">מוצרים</Link></Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/admin")}>דשבורד</Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/")}><ArrowRight className="h-4 w-4 ml-1" /> לאתר</Button>
          </div>
        </div>

        <Card className="p-6 border-gold/30">
          <form onSubmit={save} className="space-y-4">
            <div>
              <Label>מחיר משלוח שליח עד הבית (₪)</Label>
              <Input
                type="number"
                step="1"
                value={flat}
                onChange={(e) => setFlat(e.target.value)}
                required
              />
              <p className="text-xs text-muted-foreground mt-1">המחיר שייגבה על כל הזמנה — משלוח עד הבית עם שליח לכל הארץ.</p>
            </div>
            <div>
              <Label>משלוח חינם מעל סכום (₪) — אופציונלי</Label>
              <Input
                type="number"
                step="0.01"
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                placeholder="השאירי ריק כדי לבטל"
              />
              <p className="text-xs text-muted-foreground mt-1">
                לקוחות שיזמינו מעל הסכום הזה לא ישלמו דמי משלוח.
              </p>
            </div>
            <Button type="submit" disabled={saving} className="bg-gradient-gold text-black font-bold">
              {saving ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : <Save className="h-4 w-4 ml-1" />}
              שמרי הגדרות
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default AdminShipping;
