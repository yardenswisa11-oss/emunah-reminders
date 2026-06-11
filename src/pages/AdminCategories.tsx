import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowRight, Upload, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import catLace from "@/assets/cat-lace.jpg";
import catSequins from "@/assets/cat-sequins.jpg";
import catEvening from "@/assets/cat-evening.jpg";
import catShabbat from "@/assets/cat-shabbat.jpg";

const ADMIN_EMAIL = "tslil157@gmail.com";
const SIGNED_URL_EXPIRY = 60 * 60 * 24 * 365 * 50;

const CATEGORIES = [
  { key: "evening", label: "מטפחות ערב ואירועים", defaultImg: catEvening },
  { key: "premium", label: "מטפחות פרימיום", defaultImg: catLace },
  { key: "sale", label: "סייל", defaultImg: catSequins },
  { key: "volume", label: "נפחים", defaultImg: catShabbat },
];

const AdminCategories = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || !isAdmin) return;
    (async () => {
      const { data, error } = await supabase.from("category_images").select("key, image_url");
      if (error) {
        toast({ title: "שגיאה בטעינה", description: error.message, variant: "destructive" });
      } else {
        const map: Record<string, string> = {};
        (data || []).forEach((r: any) => { map[r.key] = r.image_url; });
        setOverrides(map);
      }
      setLoading(false);
    })();
  }, [authLoading, isAdmin]);

  const handleUpload = async (key: string, file: File) => {
    setSavingKey(key);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `categories/${key}-${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("product-images")
        .upload(path, file, { cacheControl: "31536000", upsert: false });
      if (upErr) throw upErr;
      const { data, error } = await supabase.storage
        .from("product-images")
        .createSignedUrl(path, SIGNED_URL_EXPIRY);
      if (error || !data?.signedUrl) throw error || new Error("שגיאה");

      const { error: dbErr } = await supabase
        .from("category_images")
        .upsert({ key, image_url: data.signedUrl }, { onConflict: "key" });
      if (dbErr) throw dbErr;

      setOverrides((p) => ({ ...p, [key]: data.signedUrl }));
      toast({ title: "התמונה עודכנה" });
    } catch (e: any) {
      toast({ title: "שגיאה", description: e.message, variant: "destructive" });
    } finally {
      setSavingKey(null);
    }
  };

  const reset = async (key: string) => {
    setSavingKey(key);
    const { error } = await supabase.from("category_images").delete().eq("key", key);
    setSavingKey(null);
    if (error) {
      toast({ title: "שגיאה", description: error.message, variant: "destructive" });
      return;
    }
    setOverrides((p) => {
      const c = { ...p };
      delete c[key];
      return c;
    });
    toast({ title: "חזרה לתמונת ברירת המחדל" });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }
  if (!user) return <Navigate to="/admin/login" replace />;
  if (!isAdmin) return <Navigate to="/admin" replace />;

  return (
    <div className="min-h-screen bg-background py-6 px-4" dir="rtl">
      <div className="container max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-heading font-bold text-gradient-gold">
            תמונות קטגוריות
          </h1>
          <Button variant="outline" size="sm" onClick={() => navigate("/admin")}>
            <ArrowRight className="h-4 w-4 ml-1" />
            לדשבורד
          </Button>
        </div>

        <p className="text-muted-foreground mb-6 text-sm">
          העלי תמונה חדשה לכל קטגוריה. התמונה תוחלף בחנות מיידית.
        </p>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-gold" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {CATEGORIES.map((c) => {
              const current = overrides[c.key] || c.defaultImg;
              const isCustom = !!overrides[c.key];
              const isSaving = savingKey === c.key;
              return (
                <Card key={c.key} className="p-4 border-gold/30">
                  <h3 className="font-shop font-bold text-gold text-lg mb-3">
                    {c.label}
                  </h3>
                  <div className="aspect-[2/3] overflow-hidden rounded-lg border border-gold/20 mb-3 bg-muted">
                    <img src={current} alt={c.label} className="h-full w-full object-cover" />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <label className="flex-1">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={isSaving}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUpload(c.key, f);
                          e.target.value = "";
                        }}
                      />
                      <Button asChild className="w-full gap-2" disabled={isSaving}>
                        <span>
                          {isSaving ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Upload className="h-4 w-4" />
                          )}
                          העלאת תמונה
                        </span>
                      </Button>
                    </label>
                    {isCustom && (
                      <Button
                        variant="outline"
                        size="icon"
                        disabled={isSaving}
                        onClick={() => reset(c.key)}
                        title="חזרה לתמונת ברירת המחדל"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminCategories;
