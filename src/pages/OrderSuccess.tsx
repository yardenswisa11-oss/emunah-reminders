import { Link, useSearchParams } from "@/lib/router-compat";
import ShopHeader from "@/components/shop/ShopHeader";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Clock } from "lucide-react";
import { useEffect, useState } from "react";

const OrderSuccess = () => {
  const [params] = useSearchParams();
  // The router may JSON-quote search values ("1042"), so read them unquoted.
  const read = (key: string) => (params.get(key) ?? "").replace(/^"|"$/g, "");
  const n = read("n") || null;
  const pending = read("pending") === "1";
  const failed = read("failed") === "1";

  // Ready-made WhatsApp message to the shop, saved by the checkout for this order only.
  const [whatsappUrl, setWhatsappUrl] = useState<string | null>(null);
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem("order_whatsapp") ?? "null") as { n?: string; url?: string } | null;
      if (saved?.url && saved.n === n && saved.url.startsWith("https://wa.me/")) setWhatsappUrl(saved.url);
    } catch { /* ignore */ }
  }, [n]);

  useEffect(() => {
    document.title = "תודה על ההזמנה | באמונה שלמה";
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <ShopHeader />
      <main dir="rtl" className="max-w-md mx-auto px-4 py-16 text-center space-y-6">
        {failed ? (
          <>
            <div className="w-16 h-16 mx-auto rounded-full bg-red-500/10 flex items-center justify-center">
              <Clock className="h-8 w-8 text-red-400" />
            </div>
            <h1 className="font-shop text-3xl font-bold text-warm-white">התשלום לא הושלם</h1>
            <p className="text-muted-foreground">ההזמנה נשמרה אבל התשלום נכשל. אפשר לנסות שוב או ליצור איתנו קשר.</p>
          </>
        ) : pending ? (
          <>
            <div className="w-16 h-16 mx-auto rounded-full bg-gold/15 flex items-center justify-center">
              <Clock className="h-8 w-8 text-gold" />
            </div>
            <h1 className="font-shop text-3xl font-bold text-warm-white">תודה — קיבלנו את ההזמנה!</h1>
            <p className="text-muted-foreground">
              ההזמנה {n && <span className="font-bold text-gold">#{n}</span>} נשמרה. נשלח לך בווצאפ קישור לתשלום מאובטח — אין צורך להזין פרטי אשראי באתר.
            </p>
            {whatsappUrl && (
              <div className="space-y-2">
                <Button asChild size="lg" className="w-full bg-whatsapp text-white font-bold hover:bg-whatsapp/90">
                  <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">שלחי לנו את ההזמנה בווצאפ</a>
                </Button>
                <p className="text-xs text-muted-foreground">כך נקבל את ההזמנה מיד ונשלח לך את קישור התשלום מהר יותר.</p>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="w-16 h-16 mx-auto rounded-full bg-gold/15 flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8 text-gold" />
            </div>
            <h1 className="font-shop text-3xl font-bold text-warm-white">תודה על ההזמנה!</h1>
            <p className="text-muted-foreground">
              ההזמנה {n && <span className="font-bold text-gold">#{n}</span>} התקבלה והיא בטיפול. נשלח לך אישור באימייל.
            </p>
          </>
        )}
        <div className="flex gap-3 justify-center pt-4">
          <Button asChild className="bg-gradient-gold text-black font-bold">
            <Link to="/shop">המשך לקנות</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/shop">לעמוד הבית</Link>
          </Button>
        </div>
      </main>
    </div>
  );
};

export default OrderSuccess;
