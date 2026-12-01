import { useEffect, useState } from "react";
import { Link } from "@/lib/router-compat";
import ShopHeader from "@/components/shop/ShopHeader";
import HostedPaymentContactFields from "@/components/shop/HostedPaymentContactFields";
import { canSubmitCheckout } from "@/lib/checkoutAvailability";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowRight, Gift, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { loadPendingGiftCard, type PendingGiftCard } from "@/lib/giftCardCheckout";

/** No-card gift checkout; submission waits for the hosted payment provider. */
export default function GiftCardCheckout() {
  const [gift, setGift] = useState<PendingGiftCard | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => { setGift(loadPendingGiftCard()); setReady(true); }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmitCheckout("gift_card")) {
      toast.info("הזמנות ייפתחו לאחר חיבור התשלום. הפרטים לא נשלחו.");
      return;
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

        {!ready ? null : !gift ? (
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

            <Card className="p-5 border-gold/30 space-y-4">
              <h2 className="font-shop text-lg font-bold text-gold">פרטי המזמינה</h2>
              <HostedPaymentContactFields idPrefix="gift-payment" value={{ name: gift.sender_name, email: gift.sender_email ?? "", phone: gift.sender_phone }} onChange={(contact) => setGift((current) => current ? { ...current, sender_name: contact.name, sender_email: contact.email, sender_phone: contact.phone } : current)} />
            </Card>
            <p role="status" className="text-sm text-muted-foreground">ההזמנות ייפתחו בקרוב. התשלום עדיין אינו זמין ואין צורך להזין פרטי אשראי באתר.</p>

            <Button type="submit" disabled={!canSubmitCheckout("gift_card")} className="w-full h-12 bg-gradient-gold text-black font-bold text-base">
              <Lock className="h-4 w-4 ml-2" />הזמנות ייפתחו בקרוב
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
