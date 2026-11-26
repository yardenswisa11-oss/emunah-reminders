import { useEffect, useState } from "react";
import { Link, useNavigate } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import ShopHeader from "@/components/shop/ShopHeader";
import PaymentMethods from "@/components/shop/PaymentMethods";
import SecureCardFields, { cardError, emptyCard, type CardState } from "@/components/shop/SecureCardFields";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowRight, Check, Gift, Loader2, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { clearPendingGiftCard, loadPendingGiftCard, type PendingGiftCard } from "@/lib/giftCardCheckout";

/** Checkout for a gift card: same secure card form, no shipping, no club offers. */
export default function GiftCardCheckout() {
  const navigate = useNavigate();
  const [gift, setGift] = useState<PendingGiftCard | null>(null);
  const [ready, setReady] = useState(false);
  const [card, setCard] = useState<CardState>(emptyCard);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => { setGift(loadPendingGiftCard()); setReady(true); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gift) return;
    const err = cardError(card);
    if (err) { toast.error(err); return; }
    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-gift-card", {
        body: {
          ...gift,
          card: {
            number: card.number.replace(/\D/g, ""),
            expiry: card.expiry,
            cvv: card.cvv.replace(/\D/g, ""),
            holder: card.holder.trim(),
            holder_id: card.holderId.replace(/\D/g, ""),
            installments: card.installments,
          },
        },
      });
      if (error || !data?.ok) throw new Error(data?.error || "נא לנסות שוב");
      clearPendingGiftCard();
      setDone(true);
      window.scrollTo({ top: 0 });
    } catch (e) {
      toast.error("שגיאה בשליחת התשלום", { description: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <ShopHeader />
      <main dir="rtl" className="max-w-3xl mx-auto px-4 py-8">
        <div className="mb-6">
          <Button asChild variant="ghost" className="gap-2">
            <Link to="/gift-card"><ArrowRight className="h-4 w-4" />חזרה לגיפטקארד</Link>
          </Button>
        </div>
        <h1 className="font-shop text-3xl font-bold text-warm-white mb-4">קופה — גיפטקארד</h1>

        {!ready ? null : done ? (
          <Card className="p-8 border-gold/40 text-center space-y-4">
            <div className="mx-auto h-16 w-16 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
              <Check className="h-8 w-8 text-black" />
            </div>
            <h2 className="font-shop text-2xl text-gold">ההזמנה התקבלה! 🎉</h2>
            <p className="text-warm-white/80">
              התשלום יעובד בהקדם, ומיד אחרי האישור הגיפטקארד יישלח ל‑<strong>{gift?.recipient_email}</strong>.
            </p>
            <Button className="bg-gradient-gold text-black font-bold" onClick={() => navigate("/shop")}>לחנות</Button>
          </Card>
        ) : !gift ? (
          <Card className="p-8 border-gold/40 text-center space-y-4">
            <Gift className="h-12 w-12 mx-auto text-gold" />
            <p className="text-warm-white/80">לא נמצאו פרטי גיפטקארד. בחרי סכום ופרטים כדי להמשיך לתשלום.</p>
            <Button asChild className="bg-gradient-gold text-black font-bold"><Link to="/gift-card">לבחירת גיפטקארד</Link></Button>
          </Card>
        ) : (
          <form onSubmit={submit} className="space-y-6">
            <Card className="p-5 border-gold/30 space-y-2">
              <h2 className="font-shop text-lg font-bold text-gold flex items-center gap-2"><Gift className="h-5 w-5" /> הגיפטקארד שלך</h2>
              <p className="text-sm text-warm-white/80">לכבוד: <strong>{gift.recipient_name}</strong> ({gift.recipient_email})</p>
              <p className="text-sm text-warm-white/80">מאת: <strong>{gift.sender_name}</strong></p>
              {gift.delivery_date && <p className="text-sm text-warm-white/80">תאריך שליחה: {gift.delivery_date}</p>}
              <div className="flex justify-between items-center pt-3 border-t border-gold/20">
                <span className="font-bold">סה״כ לתשלום</span>
                <span className="font-shop text-2xl text-gold font-bold">₪{gift.amount}</span>
              </div>
            </Card>

            <SecureCardFields card={card} setCard={setCard} />
            <PaymentMethods />

            <Button type="submit" disabled={submitting} className="w-full h-12 bg-gradient-gold text-black font-bold text-base">
              {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <><Lock className="h-4 w-4 ml-2" />לתשלום ₪{gift.amount}</>}
            </Button>
            <p className="flex items-center justify-center gap-1.5 text-xs text-warm-white/60">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> הגיפטקארד יישלח רק אחרי אישור התשלום
            </p>
          </form>
        )}
      </main>
    </div>
  );
}
