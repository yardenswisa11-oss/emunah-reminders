import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import ShopHeader from "@/components/shop/ShopHeader";
import { SeoHelmet } from "@/components/SeoHelmet";
import ShopFooter from "@/components/shop/ShopFooter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Gift, Sparkles, Mail, Calendar, Heart, ArrowLeft, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import logoShop from "@/assets/logo-shop.png";

const PRESET_AMOUNTS = [100, 200, 350, 500, 1000];
const WHATSAPP_NUMBER = "972539419361";

const GiftCard = () => {
  const [amount, setAmount] = useState<number>(350);
  const [custom, setCustom] = useState("");
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [message, setMessage] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<{ amount: number } | null>(null);

  const finalAmount = useMemo(() => {
    if (custom) {
      const n = parseInt(custom, 10);
      if (!isNaN(n) && n >= 50 && n <= 2000) return n;
    }
    return amount;
  }, [amount, custom]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || !senderPhone.trim() || !recipientName.trim() || !recipientEmail.trim()) {
      toast.error("נא למלא את כל שדות החובה");
      return;
    }
    if (finalAmount < 50 || finalAmount > 2000) {
      toast.error("סכום צריך להיות בין 50 ל‑2000 ₪");
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-gift-card", {
        body: {
          amount: finalAmount,
          sender_name: senderName.trim(),
          sender_phone: senderPhone.trim(),
          sender_email: senderEmail.trim() || undefined,
          recipient_name: recipientName.trim(),
          recipient_email: recipientEmail.trim(),
          message: message.trim() || undefined,
          delivery_date: deliveryDate || undefined,
        },
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.error || "שגיאה");
      // The gift card is emailed to the recipient only after payment is confirmed.
      setSuccess({ amount: data.request.amount });
      toast.success("הבקשה התקבלה!");
    } catch (err: any) {
      console.error(err);
      toast.error("לא הצלחנו ליצור את הגיפטקארד", { description: err?.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-screen bg-black text-warm-white">
      <SeoHelmet
        title="גיפטקארד | באמונה שלמה"
        description="שובר מתנה לחנות המטפחות של באמונה שלמה — המתנה המושלמת לכל אישה. ניתן לרכוש בכל סכום ולשלוח ישירות למייל."
        path="/gift-card"
      />
      <ShopHeader />

      <main className="max-w-6xl mx-auto px-4 py-10 md:py-16">
        {/* Hero */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gold/10 border border-gold/30 text-gold text-xs tracking-[0.3em] mb-4">
            <Sparkles className="h-3.5 w-3.5" /> GIFT CARD
          </div>
          <h1 className="font-shop text-4xl md:text-5xl text-gold mb-3">המתנה המושלמת</h1>
          <p className="font-shop-body text-warm-white/75 max-w-xl mx-auto">
            כי לפעמים הכי קל לתת לאישה שאוהבים את החופש לבחור בעצמה.
            גיפטקארד מעוצב, נשלח למייל ובקובץ PDF להדפסה.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-10">
          {/* Live preview card */}
          <div className="lg:sticky lg:top-28 self-start">
            <div className="relative aspect-[1.6/1] w-full rounded-3xl overflow-hidden border border-gold/50 shadow-gold-lg bg-[linear-gradient(135deg,#0a0a0a_0%,#1a1410_50%,#0a0a0a_100%)]">
              {/* ambient glows */}
              <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-gold/30 blur-3xl" />
              <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-gold/15 blur-3xl" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(212,175,55,0.20),transparent_60%)]" />
              {/* subtle texture */}
              <div className="absolute inset-0 opacity-[0.06] mix-blend-overlay" style={{backgroundImage:"repeating-linear-gradient(45deg,#fff 0 1px,transparent 1px 8px)"}} />

              <div className="relative h-full w-full p-6 md:p-8 flex flex-col justify-between">
                {/* Header with logo */}
                <div className="flex items-start justify-between gap-4">
                  <img
                    src={logoShop}
                    alt="באמונה שלמה"
                    className="h-14 md:h-16 w-auto object-contain drop-shadow-[0_2px_8px_rgba(212,175,55,0.5)]"
                  />
                  <div className="text-right">
                    <div className="text-[10px] tracking-[0.4em] text-gold/80">GIFT CARD</div>
                    <div className="text-[10px] tracking-[0.3em] text-warm-white/50 mt-1">גיפטקארד מתנה</div>
                  </div>
                </div>

                <div className="text-center">
                  <div className="text-[10px] tracking-[0.4em] text-gold/70 mb-1">ערך</div>
                  <div className="font-shop text-6xl md:text-7xl font-extrabold text-transparent bg-clip-text bg-gradient-gold drop-shadow-[0_2px_12px_rgba(212,175,55,0.4)]">
                    ₪{finalAmount}
                  </div>
                  <div className="mx-auto mt-2 h-px w-24 bg-gradient-to-r from-transparent via-gold to-transparent" />
                </div>

                <div className="space-y-1.5">
                  {recipientName && (
                    <div className="text-sm">
                      <span className="text-gold/70">לכבוד: </span>
                      <span className="text-warm-white font-semibold">{recipientName}</span>
                    </div>
                  )}
                  {message && (
                    <div className="text-xs text-warm-white/80 line-clamp-2 italic">"{message}"</div>
                  )}
                  {senderName && (
                    <div className="text-xs text-warm-white/70">
                      <span className="text-gold/70">מאת: </span>
                      {senderName}
                    </div>
                  )}
                </div>

                {/* Gold corner accents */}
                <div className="pointer-events-none absolute top-2 right-2 h-10 w-10 border-t-2 border-r-2 border-gold/60 rounded-tr-2xl" />
                <div className="pointer-events-none absolute top-2 left-2 h-10 w-10 border-t-2 border-l-2 border-gold/60 rounded-tl-2xl" />
                <div className="pointer-events-none absolute bottom-2 right-2 h-10 w-10 border-b-2 border-r-2 border-gold/60 rounded-br-2xl" />
                <div className="pointer-events-none absolute bottom-2 left-2 h-10 w-10 border-b-2 border-l-2 border-gold/60 rounded-bl-2xl" />
              </div>
            </div>

            {/* Perks */}
            <ul className="mt-6 space-y-2 text-sm font-shop-body text-warm-white/80">
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-gold" /> נשלח למייל הנמענת מיד אחרי התשלום</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-gold" /> תוקף שנה מיום הרכישה</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-gold" /> ניתן לממש בכל החנות</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-gold" /> אפשרות לדחות את המשלוח לתאריך מיוחד</li>
            </ul>
          </div>

          {/* Form / Success */}
          {success ? (
            <div className="rounded-2xl border border-gold/40 bg-gradient-to-b from-zinc-900 to-black p-8 text-center space-y-5">
              <div className="mx-auto h-16 w-16 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
                <Check className="h-8 w-8 text-black" />
              </div>
              <h2 className="font-shop text-2xl text-gold">הבקשה התקבלה! 🎉</h2>
              <p className="font-shop-body text-warm-white/80 leading-relaxed">
                ניצור איתך קשר בטלפון <strong dir="ltr">{senderPhone}</strong> להשלמת התשלום של ₪{success.amount}.
                <br />
                מיד אחרי התשלום הגיפטקארד יישלח ל‑<strong>{recipientEmail}</strong>.
              </p>
              <Button asChild className="bg-whatsapp text-whatsapp-foreground font-bold hover:bg-whatsapp/90">
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                    `היי, הזמנתי גיפטקארד ב־₪${success.amount} עבור ${recipientName} ואשמח להשלים את התשלום 💝`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  להשלמת התשלום בוואטסאפ
                </a>
              </Button>
              <div className="flex gap-3 justify-center pt-2">
                <Button asChild className="bg-gradient-gold text-black font-bold shadow-gold">
                  <Link to="/shop">לחנות <ArrowLeft className="h-4 w-4 mr-1" /></Link>
                </Button>
                <Button variant="outline" className="border-gold/60 text-gold" onClick={() => setSuccess(null)}>
                  גיפטקארד נוסף
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-6 rounded-2xl border border-gold/20 bg-gradient-to-b from-zinc-900/40 to-black p-6 md:p-8">
              {/* Amount picker */}
              <div className="space-y-3">
                <Label className="text-gold font-shop">בחרי סכום</Label>
                <div className="grid grid-cols-5 gap-2">
                  {PRESET_AMOUNTS.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => { setAmount(a); setCustom(""); }}
                      className={cn(
                        "py-3 rounded-xl border text-sm font-bold transition-all",
                        amount === a && !custom
                          ? "border-gold bg-gradient-gold text-black shadow-gold"
                          : "border-gold/30 text-warm-white hover:border-gold/60 bg-black/40"
                      )}
                    >
                      ₪{a}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <Label className="text-warm-white/70 text-sm shrink-0">או סכום אחר:</Label>
                  <div className="relative flex-1">
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gold">₪</span>
                    <Input
                      type="number"
                      min={50}
                      max={2000}
                      placeholder="50 - 2000"
                      value={custom}
                      onChange={(e) => setCustom(e.target.value)}
                      className="pr-8 bg-black/60 border-gold/30 text-warm-white placeholder:text-warm-white/40"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-gold/10 pt-5 space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-gold text-sm flex items-center gap-1"><Heart className="h-3.5 w-3.5" /> שם השולחת *</Label>
                    <Input value={senderName} onChange={(e) => setSenderName(e.target.value)} maxLength={80} required
                      className="bg-black/60 border-gold/30 text-warm-white" placeholder="שמך" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-gold text-sm">הטלפון שלך * (לתשלום)</Label>
                    <Input type="tel" dir="ltr" value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} maxLength={20} required
                      className="bg-black/60 border-gold/30 text-warm-white" placeholder="05X-XXXXXXX" />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-warm-white/80 text-sm">המייל שלך (אופציונלי)</Label>
                    <Input type="email" value={senderEmail} onChange={(e) => setSenderEmail(e.target.value)} maxLength={255}
                      className="bg-black/60 border-gold/30 text-warm-white" placeholder="לאישור הזמנה" />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-gold text-sm flex items-center gap-1"><Gift className="h-3.5 w-3.5" /> שם הנמענת *</Label>
                    <Input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} maxLength={80} required
                      className="bg-black/60 border-gold/30 text-warm-white" placeholder="למי את שולחת" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-gold text-sm flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> מייל הנמענת *</Label>
                    <Input type="email" value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} maxLength={255} required
                      className="bg-black/60 border-gold/30 text-warm-white" placeholder="להיכן לשלוח" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-warm-white/80 text-sm">ברכה אישית (אופציונלי)</Label>
                  <Textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500} rows={3}
                    className="bg-black/60 border-gold/30 text-warm-white resize-none" placeholder="כתבי ברכה אישית מהלב..." />
                  <div className="text-xs text-warm-white/40 text-left">{message.length}/500</div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-warm-white/80 text-sm flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> תאריך משלוח (אופציונלי)</Label>
                  <Input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)}
                    min={new Date().toISOString().split("T")[0]}
                    className="bg-black/60 border-gold/30 text-warm-white" />
                  <p className="text-xs text-warm-white/50">השאירי ריק כדי לשלוח מיד אחרי התשלום</p>
                </div>
              </div>

              <Button type="submit" disabled={loading}
                className="w-full h-14 bg-gradient-gold text-black font-shop font-bold text-lg shadow-gold hover:shadow-gold-lg">
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <>
                  <Gift className="h-5 w-5 ml-2" /> להזמנת גיפטקארד ב‑₪{finalAmount}
                </>}
              </Button>
              <p className="text-xs text-warm-white/50 text-center">
                אחרי השליחה ניצור איתך קשר לתשלום. הגיפטקארד יישלח למייל הנמענת מיד אחרי שהתשלום יתקבל.
              </p>
            </form>
          )}
        </div>
      </main>

      <ShopFooter />
    </div>
  );
};

export default GiftCard;
