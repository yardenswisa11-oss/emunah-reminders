import { useEffect, useRef, useState } from "react";
import { Sparkles, Upload, X, Loader2, Wand2, RefreshCcw, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { storefrontApiRequest, STOREFRONT_PRODUCTS_QUERY, ShopifyProduct } from "@/lib/shopify";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const MAX_BYTES = 4 * 1024 * 1024; // 4MB

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

const VirtualTryOn = () => {
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState<ShopifyProduct[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [userImage, setUserImage] = useState<string | null>(null);
  const [loadingGen, setLoadingGen] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [recommendation, setRecommendation] = useState<string>("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open || products.length) return;
    (async () => {
      try {
        const data = await storefrontApiRequest(STOREFRONT_PRODUCTS_QUERY, { first: 50 });
        setProducts(data?.data?.products?.edges || []);
      } catch (e) {
        console.error(e);
      }
    })();
  }, [open, products.length]);

  const selected = products.find((p) => p.node.id === selectedId);

  const handleFile = async (f: File) => {
    if (f.size > MAX_BYTES) {
      toast.error("התמונה גדולה מדי, עד 4MB");
      return;
    }
    const url = await fileToDataUrl(f);
    setUserImage(url);
    setResultImage(null);
    setRecommendation("");
  };

  const generate = async () => {
    if (!userImage || !selected) {
      toast.error("יש להעלות תמונה ולבחור מטפחת");
      return;
    }
    const scarfImage = selected.node.images.edges[0]?.node.url;
    if (!scarfImage) {
      toast.error("למטפחת אין תמונה");
      return;
    }
    setLoadingGen(true);
    setResultImage(null);
    setRecommendation("");
    try {
      const { data, error } = await supabase.functions.invoke("virtual-tryon", {
        body: {
          userImage,
          scarfImage,
          productTitle: selected.node.title,
          productCategories: selected.node.productType || [],
        },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      setResultImage((data as any).image);
      setRecommendation((data as any).recommendation || "");
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || "שגיאה ביצירת המדידה");
    } finally {
      setLoadingGen(false);
    }
  };

  const reset = () => {
    setUserImage(null);
    setResultImage(null);
    setRecommendation("");
    setSelectedId(null);
  };

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(true)}
        aria-label="מדידה וירטואלית"
        className="fixed bottom-24 left-4 z-40 group flex items-center gap-2 rounded-full bg-gradient-gold text-black shadow-gold-lg px-4 py-3 font-shop font-bold text-sm hover:scale-105 transition-transform"
      >
        <Sparkles className="h-5 w-5" />
        <span className="hidden sm:inline">מדידה וירטואלית AI</span>
        <span className="sm:hidden">מדידה AI</span>
        <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-rose-500 animate-pulse" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-background border-gold/30" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-shop text-2xl text-gold">
              <Sparkles className="h-6 w-6" />
              מדידה וירטואלית AI
            </DialogTitle>
            <p className="text-sm text-warm-white/70 mt-1">
              העלי תמונה שלך, בחרי מטפחת, וקבלי תצוגה איך זה ייראה עלייך + המלצת סטיילינג אישית
            </p>
          </DialogHeader>

          <div className="space-y-6 mt-4">
            {/* Step 1: upload */}
            <section>
              <h3 className="font-shop font-bold text-warm-white mb-2">1. תמונת פנים שלך</h3>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              />
              {userImage ? (
                <div className="relative inline-block">
                  <img src={userImage} alt="" className="h-40 w-40 object-cover rounded-xl border border-gold/40" />
                  <button
                    onClick={() => setUserImage(null)}
                    className="absolute -top-2 -left-2 h-7 w-7 rounded-full bg-black/80 border border-gold/40 text-gold flex items-center justify-center"
                    aria-label="הסרה"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => fileRef.current?.click()}
                  className="h-40 w-40 rounded-xl border-2 border-dashed border-gold/40 bg-black/30 flex flex-col items-center justify-center gap-2 text-gold hover:bg-gold/5 transition"
                >
                  <Upload className="h-8 w-8" />
                  <span className="text-xs">העלי תמונה</span>
                </button>
              )}
              <p className="text-[11px] text-warm-white/50 mt-2">
                עד 4MB. מומלץ תמונת פנים ברורה, חזיתית, ברקע נקי.
              </p>
            </section>

            {/* Step 2: choose product */}
            <section>
              <h3 className="font-shop font-bold text-warm-white mb-2">2. בחרי מטפחת</h3>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-64 overflow-y-auto p-1">
                {products.map((p) => {
                  const img = p.node.images.edges[0]?.node.url;
                  return (
                    <button
                      key={p.node.id}
                      onClick={() => setSelectedId(p.node.id)}
                      className={cn(
                        "relative aspect-square rounded-lg overflow-hidden border-2 transition",
                        selectedId === p.node.id ? "border-gold shadow-gold" : "border-gold/20 opacity-80 hover:opacity-100"
                      )}
                    >
                      {img ? (
                        <img src={img} alt={p.node.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-secondary" />
                      )}
                      <span className="absolute bottom-0 inset-x-0 bg-black/70 text-warm-white text-[10px] py-1 px-1 text-center truncate">
                        {p.node.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 3: generate */}
            <section className="flex flex-wrap gap-2">
              <Button
                onClick={generate}
                disabled={!userImage || !selected || loadingGen}
                size="lg"
                className="bg-gradient-gold text-black font-shop font-bold shadow-gold hover:shadow-gold-lg"
              >
                {loadingGen ? (
                  <><Loader2 className="h-5 w-5 ml-2 animate-spin" /> יוצרת את המדידה...</>
                ) : (
                  <><Wand2 className="h-5 w-5 ml-2" /> צרי מדידה</>
                )}
              </Button>
              {(userImage || resultImage) && (
                <Button onClick={reset} variant="outline" size="lg" className="border-gold/40 text-warm-white">
                  <RefreshCcw className="h-4 w-4 ml-2" /> נקי הכל
                </Button>
              )}
            </section>

            {/* Result */}
            {loadingGen && (
              <div className="rounded-xl border border-gold/30 bg-black/40 p-8 text-center">
                <Loader2 className="h-10 w-10 text-gold animate-spin mx-auto mb-3" />
                <p className="text-warm-white/80">ה-AI מודד עלייך את המטפחת... זה לוקח כ-20 שניות</p>
              </div>
            )}

            {resultImage && (
              <section className="space-y-3">
                <h3 className="font-shop font-bold text-gold text-lg">התוצאה ✨</h3>
                <div className="rounded-2xl overflow-hidden border border-gold/40 shadow-gold">
                  <img src={resultImage} alt="מדידה וירטואלית" className="w-full h-auto" />
                </div>
                {recommendation && (
                  <div className="rounded-xl border border-gold/30 bg-black/40 p-4">
                    <h4 className="font-shop font-bold text-gold mb-2 flex items-center gap-2">
                      <Sparkles className="h-4 w-4" /> המלצת סטיילינג
                    </h4>
                    <p className="text-warm-white/90 whitespace-pre-line leading-relaxed text-sm">
                      {recommendation}
                    </p>
                  </div>
                )}
                <a
                  href={resultImage}
                  download="virtual-tryon.png"
                  className="inline-flex items-center gap-2 text-gold text-sm hover:underline"
                >
                  <Download className="h-4 w-4" /> הורדת התמונה
                </a>
              </section>
            )}

            <p className="text-[10px] text-warm-white/40 text-center">
              התמונה שאת מעלה משמשת רק ליצירת המדידה ואינה נשמרת.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default VirtualTryOn;
