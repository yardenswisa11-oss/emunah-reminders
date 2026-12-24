import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "@/lib/router-compat";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ArrowRight, Upload, RotateCcw, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { removeUnusedShopPhotos } from "@/lib/shopPhotoCleanup";
import { CATEGORY_PHOTO_SIDE, shrinkPhoto } from "@/lib/shrinkPhoto";
import { SHOP_CATEGORIES, categoryPromotionText } from "@/lib/shopCategories";
import catLace from "@/assets/cat-lace.jpg";
import catSequins from "@/assets/cat-sequins.jpg";
import catEvening from "@/assets/cat-evening.jpg";
import catShabbat from "@/assets/cat-shabbat.jpg";
import catSpecialDesignAsset from "@/assets/cat-special-design.jpeg.asset.json";

const SIGNED_URL_EXPIRY = 60 * 60 * 24 * 365 * 50;

const CATEGORY_IMAGES: Record<string, string> = {
  evening: catEvening,
  special: catSpecialDesignAsset.url,
  premium: catLace,
  volume: catShabbat,
};

// Every storefront category automatically gets the same editing controls.
const CATEGORIES = [
  ...SHOP_CATEGORIES.map((category) => ({
    key: category.key,
    defaultLabel: category.label,
    defaultSubtitle: category.subtitle,
    defaultImg: CATEGORY_IMAGES[category.key] ?? catLace,
  })),
  { key: "sale", defaultLabel: "סייל", defaultSubtitle: "מבצעים", defaultImg: catSequins },
];

type Override = { image_url?: string | null; label?: string | null; subtitle?: string | null; promo_text?: string | null };

const AdminCategories = () => {
  const navigate = useNavigate();
  const { user, loading: authBaseLoading } = useAuth();
  const { isAdmin, checking: roleChecking } = useIsAdmin(user?.id);
  const authLoading = authBaseLoading || roleChecking;
  const [overrides, setOverrides] = useState<Record<string, Override>>({});
  const [drafts, setDrafts] = useState<Record<string, { label: string; subtitle: string; promo_text: string }>>({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || !isAdmin) return;
    (async () => {
      const { data, error } = await supabase
        .from("category_images")
        .select("key, image_url, label, subtitle, promo_text");
      if (error) {
        toast({ title: "שגיאה בטעינה", description: error.message, variant: "destructive" });
      } else {
        const map: Record<string, Override> = {};
        const d: Record<string, { label: string; subtitle: string; promo_text: string }> = {};
        (data || []).forEach((r: any) => {
          map[r.key] = { image_url: r.image_url, label: r.label, subtitle: r.subtitle, promo_text: r.promo_text };
        });
        CATEGORIES.forEach((c) => {
          d[c.key] = {
            label: map[c.key]?.label ?? c.defaultLabel,
            subtitle: map[c.key]?.subtitle ?? c.defaultSubtitle,
            promo_text: categoryPromotionText(c.key, map[c.key]?.promo_text),
          };
        });
        setOverrides(map);
        setDrafts(d);
      }
      setLoading(false);
    })();
  }, [authLoading, isAdmin]);

  const handleUpload = async (key: string, original: File) => {
    setSavingKey(key);
    try {
      // Every shopper downloads these on the shop's first screen, so keep them light.
      const file = await shrinkPhoto(original, CATEGORY_PHOTO_SIDE);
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

      const existing = overrides[key] || {};
      const { error: dbErr } = await supabase
        .from("category_images")
        .upsert(
          {
            key,
            image_url: data.signedUrl,
            label: existing.label ?? null,
            subtitle: existing.subtitle ?? null,
            promo_text: existing.promo_text ?? null,
          },
          { onConflict: "key" }
        );
      if (dbErr) throw dbErr;
      // The replaced photo is deleted from storage once nothing else shows it.
      await removeUnusedShopPhotos(supabase, [existing.image_url]);

      setOverrides((p) => ({ ...p, [key]: { ...p[key], image_url: data.signedUrl } }));
      toast({ title: "התמונה עודכנה" });
    } catch (e: any) {
      toast({ title: "שגיאה", description: e.message, variant: "destructive" });
    } finally {
      setSavingKey(null);
    }
  };

  const saveText = async (key: string) => {
    setSavingKey(key);
    const d = drafts[key];
    const existingImg = overrides[key]?.image_url || "";
    const { error } = await supabase
      .from("category_images")
      .upsert(
        { key, label: d.label, subtitle: d.subtitle, promo_text: d.promo_text.trim(), image_url: existingImg } as any,
        { onConflict: "key" }
      );
    setSavingKey(null);
    if (error) {
      toast({ title: "שגיאה", description: error.message, variant: "destructive" });
      return;
    }
    setOverrides((p) => ({ ...p, [key]: { ...p[key], label: d.label, subtitle: d.subtitle, promo_text: d.promo_text.trim() } }));
    toast({ title: "פרטי הקטגוריה והמבצע נשמרו" });
  };

  const reset = async (key: string) => {
    setSavingKey(key);
    const { error } = await supabase.from("category_images").delete().eq("key", key);
    setSavingKey(null);
    if (error) {
      toast({ title: "שגיאה", description: error.message, variant: "destructive" });
      return;
    }
    await removeUnusedShopPhotos(supabase, [overrides[key]?.image_url]);
    setOverrides((p) => {
      const c = { ...p };
      delete c[key];
      return c;
    });
    const cat = CATEGORIES.find((c) => c.key === key)!;
    setDrafts((p) => ({ ...p, [key]: { label: cat.defaultLabel, subtitle: cat.defaultSubtitle, promo_text: categoryPromotionText(key) } }));
    toast({ title: "חזרה לברירת המחדל" });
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
            עריכת קטגוריות
          </h1>
          <Button variant="outline" size="sm" onClick={() => navigate("/admin")}>
            <ArrowRight className="h-4 w-4 ml-1" />
            לדשבורד
          </Button>
        </div>

        <p className="text-muted-foreground mb-6 text-sm">
          ערכי שם, תיאור, תמונה וכיתוב מבצע לכל קטגוריה. כיתוב המבצע משנה את התצוגה בלבד, ולא את ההנחה בעגלה ובקופה.
        </p>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-gold" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {CATEGORIES.map((c) => {
              const current = overrides[c.key]?.image_url || c.defaultImg;
              const hasOverride =
                !!overrides[c.key]?.image_url ||
                !!overrides[c.key]?.label ||
                !!overrides[c.key]?.subtitle ||
                overrides[c.key]?.promo_text != null;
              const isSaving = savingKey === c.key;
              const draft = drafts[c.key] || { label: "", subtitle: "", promo_text: categoryPromotionText(c.key) };
              return (
                <Card key={c.key} className="p-4 border-gold/30 space-y-3">
                  <div className="aspect-[2/3] overflow-hidden rounded-lg border border-gold/20 bg-muted">
                    <img src={current} alt={draft.label} className="h-full w-full object-cover" />
                  </div>

                  <div className="space-y-2">
                    <div>
                      <Label className="text-xs">שם הקטגוריה</Label>
                      <Input
                        value={draft.label}
                        onChange={(e) =>
                          setDrafts((p) => ({ ...p, [c.key]: { ...p[c.key], label: e.target.value } }))
                        }
                      />
                    </div>
                    <div>
                      <Label className="text-xs">תיאור (כותרת משנה)</Label>
                      <Input
                        value={draft.subtitle}
                        onChange={(e) =>
                          setDrafts((p) => ({ ...p, [c.key]: { ...p[c.key], subtitle: e.target.value } }))
                        }
                      />
                    </div>
                    <div>
                      <Label htmlFor={`promo-${c.key}`} className="text-xs">כיתוב המבצע</Label>
                      <Input
                        id={`promo-${c.key}`}
                        value={draft.promo_text}
                        maxLength={100}
                        placeholder="למשל: 20% הנחה או 2+1"
                        onChange={(e) => setDrafts((p) => ({ ...p, [c.key]: { ...p[c.key], promo_text: e.target.value } }))}
                      />
                      <p className="mt-1 text-xs text-muted-foreground">השאירי ריק להסרת הכיתוב. שינוי הכיתוב אינו משנה את המחיר.</p>
                    </div>
                    <Button
                      size="sm"
                      className="w-full gap-2"
                      disabled={isSaving}
                      onClick={() => saveText(c.key)}
                    >
                      <Save className="h-4 w-4" />
                      שמירת שם, תיאור ומבצע
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-gold/15">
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
                      <Button asChild variant="outline" className="w-full gap-2" disabled={isSaving}>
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
                    {hasOverride && (
                      <Button
                        variant="outline"
                        size="icon"
                        disabled={isSaving}
                        onClick={() => reset(c.key)}
                        title="חזרה לברירת מחדל"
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
