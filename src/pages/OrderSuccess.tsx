import { Link, useSearchParams } from "react-router-dom";
import ShopHeader from "@/components/shop/ShopHeader";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Clock } from "lucide-react";
import { useEffect } from "react";

const OrderSuccess = () => {
  const [params] = useSearchParams();
  const n = params.get("n");
  const pending = params.get("pending") === "1";
  const failed = params.get("failed") === "1";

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
              ההזמנה {n && <span className="font-bold text-gold">#{n}</span>} נשמרה. ההזמנה תשלח בדואר רשום (25 ₪) לכל הארץ. ניצור איתך קשר לתיאום תשלום ומשלוח.
            </p>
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
            <Link to="/">לעמוד הבית</Link>
          </Button>
        </div>
      </main>
    </div>
  );
};

export default OrderSuccess;
