import { useEffect, useRef, useState } from "react";
import { Sparkles, Upload, X, Loader2, Wand2, RefreshCcw, Download, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { storefrontApiRequest, STOREFRONT_PRODUCTS_QUERY, ShopifyProduct } from "@/lib/shopify";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { registerClub } from "@/lib/club.functions";
import ClubMailingConsent from "./ClubMailingConsent";
import { Link } from "@tanstack/react-router";


const MAX_BYTES = 4 * 1024 * 1024; // 4MB

const TYING_STYLES = [
  { key: "model", label: "כמו הדוגמנית", desc: "בדיוק אותה קשירה כמו בתמונת המוצר" },
  { key: "classic", label: "קלאסי", desc: "כיסוי מסורתי וצנוע, קשירה אחורית נקייה" },
  { key: "turban", label: "טורבן", desc: "ליפוף הדוק בסגנון טורבן אלגנטי" },
  { key: "bow", label: "פפיון", desc: "קשר פפיון מעוצב בצד או למעלה" },
  { key: "volume", label: "נפח / וליום", desc: "כיסוי עם נפח גבוה ותפוח מאחור" },
  { key: "tails", label: "זנבות נופלים", desc: "קצוות ארוכים נופלים על הכתפיים" },
  { key: "side-knot", label: "קשר צד", desc: "קשר רומנטי בצד הראש" },
] as const;

type TyingKey = (typeof TYING_STYLES)[number]["key"];

const TYING_PROMPTS: Record<TyingKey, string> = {
  model: "Replicate EXACTLY the same tying/wrapping style shown on the model in the product reference photo: identical folds, identical knot position, identical volume, identical placement of the ends and identical way the fabric frames the face. Copy the wrap geometry precisely, only adapt it to the person's head shape and photo angle. Keep exactly one head and one face, and cover all the hair.",
  classic: "Tie the scarf in a classic modest Jewish style: smoothly wrapped around the head, fully covering the hair, with a clean knot at the back of the head and the ends tucked in neatly.",
  turban: "Wrap the scarf as an elegant turban: tightly twisted around the head, crossed at the front, with the ends tucked in so no fabric hangs down.",
  bow: "Tie the scarf with a decorative bow on the side (or top) of the head — the bow should be neat, symmetrical and clearly visible, while the rest of the hair is fully covered.",
  volume: "Wrap the scarf with high volume / puff on the top-back of the head (popular Israeli 'nefach' style), creating a tall rounded-sm silhouette, ends tied at the nape.",
  tails: "Create a simple Israeli falling-ends wrap. Cover the hair with ONE scarf layer and make ONE small knot centered at the nape. From that single knot, show EXACTLY TWO narrow fabric ends only: one end falls vertically over the viewer's left shoulder and one end falls vertically over the viewer's right shoulder. Both ends begin behind the ears, remain below the jaw, and hang down with gravity to chest level. The face, cheeks, chin and neck front stay completely clear. Do not wrap either end around the face or neck. Do not add bows, loops, side knots, turban folds, floating fabric, wide wings, extra tails, duplicated fabric, a second scarf, a second head, or a second face.",
  "side-knot": "Tie the scarf with a romantic knot on one side of the head, ends slightly visible, hair fully covered, soft draping around the face.",
};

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
  const [tyingStyle, setTyingStyle] = useState<TyingKey>("classic");
  const [loadingGen, setLoadingGen] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [recommendation, setRecommendation] = useState<string>("");
  const fileRef = useRef<HTMLInputElement>(null);

  // Club membership gate
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isMember, setIsMember] = useState<boolean | null>(null);
  const [joining, setJoining] = useState(false);
  const register = useServerFn(registerClub);
  const [clubMailingConsent, setClubMailingConsent] = useState(false);

  useEffect(() => {
    if (!open) return;
    (async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const email = sessionData.session?.user?.email ?? null;
      setUserEmail(email);
      if (!email) {
        setIsMember(false);
        return;
      }
      const { data } = await supabase.rpc("am_i_club_member");
      setIsMember(!!data);
    })();
  }, [open]);

  const joinClub = async () => {
    if (!userEmail) {
      toast.error("יש להתחבר לחשבון כדי להצטרף למועדון");
      return;
    }
    if (!clubMailingConsent) { toast.error("יש לאשר קבלת דיוורים כדי להצטרף למועדון."); return; }
    setJoining(true);
    try {
      const membership = await register({ data: { mailingConsent: clubMailingConsent } });
      setIsMember(true);
      toast.success(membership.alreadyMember ? "את כבר רשומה במועדון 💛" : "הצטרפת למועדון 💛 אפשר להתחיל למדוד");
      if (membership.emailStatus === "failed") toast.error("ההצטרפות אושרה, אך מייל האישור לא נשלח כרגע. ננסה שוב בכניסה הבאה.");
    } catch {
      toast.error("ההצטרפות למועדון נכשלה, נסי שוב");
      return;
    } finally {
      setJoining(false);
    }
  };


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
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      toast.error("יש להתחבר כדי להשתמש במדידה הוירטואלית");
      return;
    }
    if (isMember === false) {
      toast.error("המדידה הוירטואלית זמינה לחברות מועדון בלבד — ההצטרפות חינם 💛");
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
      const styleObj = TYING_STYLES.find((s) => s.key === tyingStyle);
      if (!styleObj) {
        toast.error("יש לבחור סוג קשירה");
        return;
      }
      const { data, error } = await supabase.functions.invoke("virtual-tryon", {
        body: {
          userImage,
          scarfImage,
          productTitle: selected.node.title,
          productCategories: selected.node.productType || [],
          tyingStyle: styleObj.label,
          tyingInstructions: TYING_PROMPTS[tyingStyle],
        },
      });
      if (error) {
        // Supabase throws a generic English error on non-2xx — read the Hebrew message from the body
        let msg = "";
        try {
          const res = (error as any)?.context;
          if (res && typeof res.json === "function") {
            const body = await res.json();
            msg = body?.error || "";
          }
        } catch {
          /* ignore */
        }
        throw new Error(msg || "שגיאה ביצירת המדידה, נסי שוב בעוד רגע");
      }
      if ((data as any)?.error) throw new Error((data as any).error);
      setResultImage((data as any).image);
      setRecommendation((data as any).recommendation || "");
    } catch (e: any) {
      const raw = e?.message || "";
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

  return (
    <>
      {/* Always-visible full-width bottom banner */}
      <div
        dir="rtl"
        className="fixed bottom-0 inset-x-0 z-30"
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
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-background border-gold/30" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-shop text-2xl text-gold">
              <Sparkles className="h-6 w-6" />
              מדידה וירטואלית AI
            </DialogTitle>
            <p className="text-sm text-warm-white/70 mt-1">
              צלמי או העלי תמונה, בחרי מטפחת וסוג קשירה — וקבלי תצוגה איך זה ייראה עלייך
            </p>
            <p className="text-xs text-rose-300/90 mt-1">
              ⓘ המדידה הוירטואלית זמינה לחברות מועדון בלבד (הצטרפות חינם), ומוגבלת למדידה אחת ביום.
            </p>
            {isMember === false && (
              <div className="mt-3 rounded-xl border border-gold/40 bg-black/40 p-3 text-right">
                <p className="text-sm text-warm-white font-shop-body">
                  {userEmail
                    ? "עדיין לא הצטרפת למועדון? ההצטרפות חינם ופותחת לך את המדידה הוירטואלית."
                    : "יש להתחבר לחשבון ולהצטרף למועדון (חינם) כדי להשתמש במדידה הוירטואלית."}
                </p>
                {!userEmail && (
                  <Button asChild size="sm" className="mt-3">
                    <Link to="/club">הרשמה למועדון בחינם</Link>
                  </Button>
                )}
                {userEmail && (
                  <div className="mt-3 space-y-2">
                  <ClubMailingConsent id="tryon-club-mailing" checked={clubMailingConsent} onChange={setClubMailingConsent} />
                  <Button
                    onClick={joinClub}
                    disabled={joining || !clubMailingConsent}
                    size="sm"
                    className="mt-2 bg-gradient-gold text-black font-shop font-bold"
                  >
                    {joining ? "מצטרפת..." : "הצטרפי למועדון בחינם"}
                  </Button>
                  </div>
                )}
              </div>
            )}


          </DialogHeader>

          <div className="space-y-6 mt-4">
            {/* Step 1: photo */}
            <section>
              <h3 className="font-shop font-bold text-warm-white mb-2">1. תמונת פנים שלך</h3>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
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
