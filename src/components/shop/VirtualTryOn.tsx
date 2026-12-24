import { cardPhotoUrl } from "@/lib/shopPhotoThumb";
import { useEffect, useRef, useState } from "react";
import { Sparkles, Upload, X, Loader2, Wand2, RefreshCcw, Download, Camera, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { storefrontApiRequest, STOREFRONT_PRODUCTS_QUERY, ShopifyProduct } from "@/lib/shopify";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { confirmFittingDelivered, generateClubTryOn } from "@/lib/virtualTryOn.functions";
import { TYING_STYLES, type TyingKey } from "@/lib/virtualTryOn";
import { useFittingAccessStore } from "@/lib/fittingAccessStore";
import { Link } from "@/lib/router-compat";
import { useSearch } from "@tanstack/react-router";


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
  const generateFitting = useServerFn(generateClubTryOn);
  const confirmDelivered = useServerFn(confirmFittingDelivered);
  const fittingEmail = useFittingAccessStore((state) => state.email);
  const hydrateFitting = useFittingAccessStore((state) => state.hydrate);
  const search = useSearch({ strict: false });
  const returningToFitting = "tryon" in search && (search.tryon === "1" || search.tryon === 1);
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState<ShopifyProduct[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [userImage, setUserImage] = useState<string | null>(null);
  const [tyingStyle, setTyingStyle] = useState<TyingKey>("classic");
  const [loadingGen, setLoadingGen] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [recommendation, setRecommendation] = useState<string>("");
  const [zoomedId, setZoomedId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { hydrateFitting(); }, [hydrateFitting]);
  useEffect(() => { if (returningToFitting) setOpen(true); }, [returningToFitting]);

  // Camera capture state
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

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

  // Stop camera when dialog closes
  useEffect(() => {
    if (!open) stopCamera();
  }, [open]);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  };

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1024 }, height: { ideal: 1024 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOn(true);
      // wait next tick so videoRef is mounted
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch (e: any) {
      console.error(e);
      setCameraError("לא הצלחנו לפתוח את המצלמה. בדקי הרשאות בדפדפן.");
      toast.error("אין גישה למצלמה");
    }
  };

  const capturePhoto = () => {
    const v = videoRef.current;
    if (!v || !streamRef.current) return;
    const w = v.videoWidth || 720;
    const h = v.videoHeight || 720;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, w, h);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    setUserImage(dataUrl);
    setResultImage(null);
    setRecommendation("");
    stopCamera();
  };

  const selected = products.find((p) => p.node.id === selectedId);

  const handleFile = async (f: File) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) {
      toast.error("יש להעלות תמונת JPG, PNG או WEBP.");
      return;
    }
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
    if (!fittingEmail) { toast.error("יש להזין את המייל הרשום במועדון כדי למדוד."); return; }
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
      const result = await generateFitting({
        data: {
          email: fittingEmail,
          userImage,
          productId: selected.node.id,
          tyingStyle,
        },
      });
      setResultImage(result.image);
      setRecommendation(result.recommendation);
      // The daily fitting counts only once the picture is actually here.
      // Awaited so the button stays busy until the attempt is final.
      await confirmDelivered({ data: { email: fittingEmail } }).catch(() => {});
    } catch (e: unknown) {
      const raw = e instanceof Error ? e.message : "";
      const msg = /non-2xx|Failed to send|FunctionsHttpError|fetch/i.test(raw)
        ? "שגיאה ביצירת המדידה, נסי שוב בעוד רגע"
        : raw || "שגיאה ביצירת המדידה";
      toast.error(msg);
    } finally {
      setLoadingGen(false);
    }

  };

  const reset = () => {
    setUserImage(null);
    setResultImage(null);
    setRecommendation("");
    setSelectedId(null);
    stopCamera();
  };

  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener("open-virtual-tryon", handler);
    return () => window.removeEventListener("open-virtual-tryon", handler);
  }, []);

  const zoomed = zoomedId ? products.find((p) => p.node.id === zoomedId) : undefined;
  const zoomedImg = zoomed?.node.images.edges[0]?.node.url;

  return (
    <>
      {/* Always-visible full-width bottom banner */}
      <div
        dir="rtl"
        className="fixed bottom-0 inset-x-0 z-30 bg-black"
      >
        <button
          onClick={() => setOpen(true)}
          aria-label="מדידה וירטואלית AI"
          className="w-full flex items-center justify-center gap-2 bg-gradient-gold text-black border-t-2 border-gold-light/60 shadow-[0_-4px_20px_-4px_hsl(var(--gold)/0.5)] px-4 py-2.5 font-shop font-black hover:brightness-110 active:brightness-95 transition"
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span className="text-xs sm:text-sm leading-tight whitespace-nowrap">
            ✨ מדידה וירטואלית AI — לחברות מועדון
          </span>
        </button>
      </div>



      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="nxtpro-block max-w-3xl max-h-[90vh] overflow-y-auto bg-background border-gold/30" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-shop text-2xl text-gold">
              <Sparkles className="h-6 w-6" />
              מדידה וירטואלית AI
            </DialogTitle>
            <p className="text-sm text-warm-white/70 mt-1">
              צלמי או העלי תמונה, בחרי מטפחת וסוג קשירה — וקבלי תצוגה איך זה ייראה עלייך
            </p>
            <p className="text-xs text-warm-white/70 mt-1">
              מוגבל למדידה 1 ביום
            </p>
          </DialogHeader>

          {!fittingEmail ? (
            <div className="space-y-4 py-6 text-center">
              <p className="text-foreground">המדידה הווירטואלית מיועדת לחברות מועדון.</p>
              <Button asChild className="w-full"><Link to="/shop-login">כניסה עם מייל</Link></Button>
              <Button asChild variant="outline" className="w-full"><Link to="/club?fitting=1">הרשמה למועדון בחינם</Link></Button>
            </div>
          ) : (
          <div className="space-y-6 mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span dir="ltr" className="text-muted-foreground break-all">{fittingEmail}</span>
              <Button asChild variant="link" size="sm" className="h-auto p-0 text-gold">
                <Link to="/shop-login">אימות מייל מחדש</Link>
              </Button>
            </div>
            {/* Step 1: photo */}
            <section>
              <h3 className="font-shop font-bold text-warm-white mb-2">1. תמונת פנים שלך</h3>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              />

              {/* Live camera preview */}
              {cameraOn && (
                <div className="space-y-2">
                  <div className="relative inline-block rounded-xl overflow-hidden border border-gold/40 bg-black">
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="h-56 w-56 object-cover -scale-x-100"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={capturePhoto}
                      className="bg-gradient-gold text-black font-shop font-bold"
                    >
                      <Camera className="h-4 w-4 ml-2" /> צלמי עכשיו
                    </Button>
                    <Button onClick={stopCamera} variant="outline" className="border-gold/40 text-warm-white">
                      <X className="h-4 w-4 ml-2" /> ביטול
                    </Button>
                  </div>
                </div>
              )}

              {/* Existing photo */}
              {!cameraOn && userImage && (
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
              )}

              {/* Empty state: choose camera or upload */}
              {!cameraOn && !userImage && (
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={startCamera}
                    className="h-40 w-40 rounded-xl border-2 border-dashed border-gold/40 bg-black/30 flex flex-col items-center justify-center gap-2 text-gold hover:bg-gold/5 transition"
                  >
                    <Camera className="h-8 w-8" />
                    <span className="text-xs font-bold">צלמי עכשיו</span>
                    <span className="text-[10px] text-warm-white/60">מצלמת הדפדפן</span>
                  </button>
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="h-40 w-40 rounded-xl border-2 border-dashed border-gold/40 bg-black/30 flex flex-col items-center justify-center gap-2 text-gold hover:bg-gold/5 transition"
                  >
                    <Upload className="h-8 w-8" />
                    <span className="text-xs font-bold">העלי תמונה</span>
                    <span className="text-[10px] text-warm-white/60">מהמכשיר</span>
                  </button>
                </div>
              )}

              {cameraError && (
                <p className="text-[11px] text-rose-400 mt-2">{cameraError}</p>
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
                  const img = cardPhotoUrl(p.node.images.edges[0]?.node);
                  return (
                    <div
                      key={p.node.id}
                      className={cn(
                        "relative aspect-square rounded-lg overflow-hidden border-2 transition",
                        selectedId === p.node.id ? "border-gold shadow-gold" : "border-gold/20"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedId(p.node.id)}
                        aria-pressed={selectedId === p.node.id}
                        className={cn(
                          "block w-full h-full transition",
                          selectedId === p.node.id ? "" : "opacity-80 hover:opacity-100"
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
                      {img && (
                        <button
                          type="button"
                          onClick={() => setZoomedId(p.node.id)}
                          aria-label={`הגדלת התמונה של ${p.node.title}`}
                          className="absolute top-1 left-1 flex h-8 w-8 items-center justify-center rounded-full bg-black/75 text-gold border border-gold/50 hover:bg-black"
                        >
                          <ZoomIn className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Step 3: tying style */}
            <section>
              <h3 className="font-shop font-bold text-warm-white mb-2">3. בחרי סוג קשירה</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {TYING_STYLES.map((s) => (
                  <button
                    key={s.key}
                    onClick={() => setTyingStyle(s.key)}
                    className={cn(
                      "text-right rounded-lg border-2 p-3 transition",
                      tyingStyle === s.key
                        ? "border-gold bg-gold/10 shadow-gold"
                        : "border-gold/20 bg-black/30 hover:border-gold/50"
                    )}
                  >
                    <div className="font-shop font-bold text-warm-white text-sm">{s.label}</div>
                    <div className="text-[11px] text-warm-white/60 mt-0.5 leading-snug">{s.desc}</div>
                  </button>
                ))}
              </div>
            </section>

            {/* Step 4: generate */}
            <p className="rounded-lg border border-gold/40 bg-gold/10 px-3 py-2 text-sm text-warm-white">
              <strong className="text-gold">חשוב:</strong> הישארי במסך הזה עד שהתמונה מופיעה. יציאה באמצע עלולה לנצל את המדידה היומית שלך.
            </p>
            <section className="flex flex-wrap gap-2">
              <Button
                onClick={generate}
                disabled={!fittingEmail || !userImage || !selected || loadingGen}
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
                <p className="mt-2 text-sm font-bold text-gold">נא לא לצאת מהמסך ולא לסגור את החלון</p>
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
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!zoomed} onOpenChange={(o) => { if (!o) setZoomedId(null); }}>
        <DialogContent className="nxtpro-block max-w-lg max-h-[92vh] overflow-y-auto bg-background border-gold/30 p-4" dir="rtl">
          <DialogHeader>
            <DialogTitle className="font-shop text-lg text-gold text-right pr-8">
              {zoomed?.node.title}
            </DialogTitle>
          </DialogHeader>
          {zoomedImg && (
            <img
              src={zoomedImg}
              alt={zoomed?.node.title ?? ""}
              className="w-full max-h-[65vh] object-contain rounded-xl border border-gold/30"
            />
          )}
          <Button
            type="button"
            className="w-full bg-gradient-gold text-black font-shop font-bold"
            onClick={() => {
              if (zoomed) setSelectedId(zoomed.node.id);
              setZoomedId(null);
            }}
          >
            בחרי מטפחת זו
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default VirtualTryOn;
