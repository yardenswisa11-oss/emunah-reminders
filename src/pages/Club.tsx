import { useEffect, useState } from "react";
import { Link, useSearchParams } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import ShopHeader from "@/components/shop/ShopHeader";
import ClubEmailRegistration from "@/components/shop/ClubEmailRegistration";
import ClubMailingConsent from "@/components/shop/ClubMailingConsent";
import { registerClub } from "@/lib/club.functions";
import { useServerFn } from "@tanstack/react-start";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Crown,
  Sparkles,
  Gift,
  Copy,
  Check,
  Loader2,
  Tag,
  ShoppingBag,
  ArrowRight,
  Heart,
} from "lucide-react";

type DiscountCode = {
  id: string;
  code: string;
  description: string | null;
  percent_off: number | null;
  amount_off: number | null;
  min_order_amount: number | null;
  expires_at: string | null;
};

type Order = {
  id: string;
  order_number: number;
  total: number;
  payment_status: string;
  fulfillment_status: string;
  created_at: string;
};

const WELCOME_CODE = "WELCOME10";

const Club = () => {
  const { user, loading: authLoading } = useAuth();
  const register = useServerFn(registerClub);
  const [search] = useSearchParams();
  const mailing = search.get("mailing");
  const [codes, setCodes] = useState<DiscountCode[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [registrationError, setRegistrationError] = useState("");
  const [membershipNotice, setMembershipNotice] = useState("");
  const [requiredMailingConsent, setRequiredMailingConsent] = useState(false);

  // Gift card balance lookup
  const [giftInput, setGiftInput] = useState("");
  const [giftLoading, setGiftLoading] = useState(false);
  const [giftResult, setGiftResult] = useState<
    | { ok: true; code: string; balance: number; message: string }
    | { ok: false; message: string }
    | null
  >(null);


  useEffect(() => {
    if (authLoading) return;
    if (!user) return;
    (async () => {
      setLoadingData(true);
      setRegistrationError("");
      try {
        const membership = await register({ data: { mailingConsent: mailing === "yes" ? true : mailing === "no" ? false : null } });
        setMembershipNotice(membership.alreadyMember ? "את כבר רשומה במועדון 💛" : "הצטרפותך למועדון אושרה 💛");
        if (membership.alreadyMember) toast.success("את כבר רשומה במועדון 💛", { id: "club-already-member" });
        if (membership.emailStatus === "failed") toast.error("ההצטרפות אושרה, אך מייל האישור לא נשלח כרגע. ננסה שוב בכניסה הבאה.");
        // Active, non-expired codes
        const nowIso = new Date().toISOString();
        const { data: codesData } = await supabase
          .from("discount_codes")
          .select("id, code, description, percent_off, amount_off, min_order_amount, expires_at")
          .eq("active", true)
          .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
          .order("created_at", { ascending: false })
          .limit(12);
        setCodes((codesData as DiscountCode[]) || []);

        // Personal recent orders (RLS already scopes to auth.uid())
        const { data: ordersData } = await supabase
          .from("orders")
          .select("id, order_number, total, payment_status, fulfillment_status, created_at")
          .order("created_at", { ascending: false })
          .limit(5);
        setOrders((ordersData as Order[]) || []);
      } catch (err) {
        setRegistrationError(err instanceof Error ? err.message : "לא הצלחנו להשלים את ההצטרפות, נסי שוב.");
      } finally {
        setLoadingData(false);
      }
    })();
  }, [user, authLoading, register, mailing]);

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success("הקוד הועתק!");
      setTimeout(() => setCopiedCode((c) => (c === code ? null : c)), 1500);
    } catch {
      toast.error("לא הצלחנו להעתיק");
    }
  };

  const checkGift = async () => {
    const code = giftInput.trim().toUpperCase();
    if (!code) return;
    setGiftLoading(true);
    setGiftResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("validate-promo-code", {
        body: { code, subtotal: 9999999, email: user?.email },
      });
      if (error) throw error;
      if (!data?.valid || data.type !== "gift_card") {
        setGiftResult({ ok: false, message: data?.message || "גיפטקארד לא נמצא" });
        return;
      }
      setGiftResult({
        ok: true,
        code: data.code,
        balance: Number(data.amount),
        message: data.message,
      });
    } catch {
      setGiftResult({ ok: false, message: "שגיאה בבדיקת היתרה" });
    } finally {
      setGiftLoading(false);
    }
  };

  const formatBenefit = (c: DiscountCode) => {
    if (c.percent_off) return `${c.percent_off}% הנחה`;
    if (c.amount_off) return `${Number(c.amount_off).toFixed(0)}₪ הנחה`;
    return "הטבה";
  };

  if (authLoading || (user && loadingData)) {
    return (
      <div className="min-h-screen bg-background">
        <ShopHeader />
        <div className="flex items-center justify-center py-32">
          <Loader2 className="h-8 w-8 animate-spin text-gold" />
        </div>
      </div>
    );
  }

  if (!user) return <div className="min-h-screen bg-background"><ShopHeader /><ClubEmailRegistration /></div>;

  if (registrationError) return <div className="min-h-screen bg-background"><ShopHeader /><main dir="rtl" className="mx-auto max-w-md px-5 py-16 text-center"><p role="alert" className="text-destructive">{registrationError}</p>{registrationError === "יש לאשר קבלת דיוורים כדי להצטרף למועדון." ? <div className="mt-5 space-y-4"><ClubMailingConsent id="verified-club-mailing" checked={requiredMailingConsent} onChange={setRequiredMailingConsent} /><Button disabled={!requiredMailingConsent} onClick={() => window.location.assign("/club?mailing=yes")}>השלמת ההצטרפות למועדון</Button></div> : <Button variant="outline" className="mt-4" onClick={() => window.location.reload()}>נסי שוב</Button>}</main></div>;

  const displayName = user.user_metadata?.first_name || user.email?.split("@")[0] || "חברה יקרה";

  return (
    <div className="min-h-screen bg-background">
      <ShopHeader />
      <main dir="rtl" className="max-w-5xl mx-auto px-4 py-8">
        {membershipNotice && <p role="status" className="text-gold font-bold mb-4">{membershipNotice}</p>}
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-gold/40 bg-gradient-to-br from-black via-navy-deep to-black p-8 md:p-12 mb-8">
          <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-gold/20 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-gold/10 blur-3xl" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <Crown className="h-5 w-5 text-gold" />
              <span className="text-[11px] uppercase tracking-[0.3em] text-gold/80 font-shop font-semibold">
                מועדון באמונה שלמה
              </span>
            </div>
            <h1 className="font-shop text-3xl md:text-5xl font-bold text-gradient-gold mb-3">
              שלום {displayName} 💛
            </h1>
            <p className="text-warm-white/80 font-shop-body max-w-xl">
              ברוכה הבאה לאזור האישי שלך במועדון. כאן תמצאי את ההטבות, קודי ההנחה,
              היתרה בגיפטקארד וההזמנות האחרונות שלך.
            </p>
          </div>
        </section>

        {/* Welcome code */}
        <Card className="p-5 border-gold/40 bg-gradient-to-l from-gold/10 to-transparent mb-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
                <Sparkles className="h-6 w-6 text-black" />
              </div>
              <div>
                <p className="text-xs text-warm-white/70 font-shop-body">
                  הטבת הצטרפות
                </p>
                <p className="font-shop text-lg font-bold text-gold">
                  10% הנחה ברכישה הראשונה
                </p>
              </div>
            </div>
            <button
              onClick={() => copy(WELCOME_CODE)}
              aria-label="העתק קוד קופון WELCOME10"
              className="flex items-center gap-2 h-12 px-5 rounded-full border-2 border-dashed border-gold bg-black/40 text-gold font-shop font-extrabold text-lg tracking-[0.25em] hover:bg-gold/10 transition-colors"
            >
              {copiedCode === WELCOME_CODE ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {WELCOME_CODE}
            </button>
          </div>
        </Card>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Active member codes */}
          <Card className="p-5 border-gold/30">
            <div className="flex items-center gap-2 mb-4">
              <Tag className="h-5 w-5 text-gold" />
              <h2 className="font-shop text-lg font-bold text-warm-white">
                הטבות פעילות
              </h2>
            </div>
            {codes.length === 0 ? (
              <p className="text-sm text-warm-white/60 font-shop-body">
                אין כרגע הטבות נוספות פעילות. שמרי על הקוד למעלה — הוא זמין תמיד.
              </p>
            ) : (
              <div className="space-y-2">
                {codes.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-gold/20 bg-black/30 p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-shop font-bold text-gold tracking-wider">
                          {c.code}
                        </span>
                        <Badge className="bg-gold/20 text-gold border-gold/40 text-[10px]">
                          {formatBenefit(c)}
                        </Badge>
                      </div>
                      {c.description && (
                        <p className="text-xs text-warm-white/70 font-shop-body mt-1 truncate">
                          {c.description}
                        </p>
                      )}
                      {c.min_order_amount && Number(c.min_order_amount) > 0 && (
                        <p className="text-[11px] text-warm-white/50 mt-0.5">
                          מינימום הזמנה ₪{Number(c.min_order_amount).toFixed(0)}
                        </p>
                      )}
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copy(c.code)}
                      className="border-gold/40 text-gold shrink-0"
                    >
                      {copiedCode === c.code ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Gift card balance */}
          <Card className="p-5 border-gold/30">
            <div className="flex items-center gap-2 mb-4">
              <Gift className="h-5 w-5 text-gold" />
              <h2 className="font-shop text-lg font-bold text-warm-white">
                בדיקת יתרת גיפטקארד
              </h2>
            </div>
            <div className="space-y-3">
              <div>
                <Label className="text-xs text-warm-white/70">קוד הגיפטקארד</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    value={giftInput}
                    onChange={(e) => setGiftInput(e.target.value.toUpperCase())}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        checkGift();
                      }
                    }}
                    placeholder="GIFT-XXXXXX"
                    dir="ltr"
                    className="uppercase tracking-wider"
                  />
                  <Button
                    onClick={checkGift}
                    disabled={giftLoading || !giftInput.trim()}
                    className="bg-gradient-gold text-black font-bold shrink-0"
                  >
                    {giftLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      "בדקי"
                    )}
                  </Button>
                </div>
              </div>
              {giftResult && giftResult.ok && (
                <div className="rounded-lg border border-gold/40 bg-gold/10 p-3">
                  <p className="text-xs text-warm-white/70">{giftResult.code}</p>
                  <p className="font-shop text-2xl font-bold text-gold">
                    ₪{giftResult.balance.toFixed(0)}
                  </p>
                  <p className="text-[11px] text-warm-white/60 mt-1">
                    {giftResult.message}
                  </p>
                </div>
              )}
              {giftResult && !giftResult.ok && (
                <p className="text-sm text-destructive">{giftResult.message}</p>
              )}
              <p className="text-[11px] text-warm-white/50 font-shop-body">
                אפשר לרכוש גיפטקארד <Link to="/gift-card" className="text-gold underline">כאן</Link>.
              </p>
            </div>
          </Card>

          {/* Recent orders */}
          <Card className="p-5 border-gold/30 md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <ShoppingBag className="h-5 w-5 text-gold" />
              <h2 className="font-shop text-lg font-bold text-warm-white">
                ההזמנות האחרונות שלי
              </h2>
            </div>
            {orders.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-sm text-warm-white/60 font-shop-body mb-3">
                  עדיין לא בוצעו הזמנות.
                </p>
                <Button asChild className="bg-gradient-gold text-black font-bold">
                  <Link to="/shop">
                    לחנות <ArrowRight className="h-4 w-4 mr-1" />
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {orders.map((o) => (
                  <div
                    key={o.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-gold/20 bg-black/30 p-3"
                  >
                    <div>
                      <p className="font-bold text-warm-white text-sm">
                        הזמנה #{o.order_number}
                      </p>
                      <p className="text-[11px] text-warm-white/60">
                        {new Date(o.created_at).toLocaleDateString("he-IL")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] border-gold/30 text-warm-white/80">
                        {o.payment_status === "paid" ? "שולם" : "ממתין"}
                      </Badge>
                      <span className="font-shop font-bold text-gold">
                        ₪{Number(o.total).toFixed(0)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Perks */}
          <Card className="p-5 border-gold/30 md:col-span-2 bg-gradient-to-l from-gold/5 to-transparent">
            <h2 className="font-shop text-lg font-bold text-gold mb-3 flex items-center gap-2">
              <Heart className="h-5 w-5" /> הטבות המועדון
            </h2>
            <ul className="grid sm:grid-cols-2 gap-2 text-sm text-warm-white/85 font-shop-body">
              <li className="flex items-start gap-2">
                <Sparkles className="h-4 w-4 text-gold mt-0.5 shrink-0" />
                10% הנחה ברכישה הראשונה
              </li>
              <li className="flex items-start gap-2">
                <Sparkles className="h-4 w-4 text-gold mt-0.5 shrink-0" />
                גישה מוקדמת לקולקציות חדשות
              </li>
              <li className="flex items-start gap-2">
                <Sparkles className="h-4 w-4 text-gold mt-0.5 shrink-0" />
                מבצעים בלעדיים לחברות מועדון
              </li>
              <li className="flex items-start gap-2">
                <Sparkles className="h-4 w-4 text-gold mt-0.5 shrink-0" />
                הפתעת יום הולדת 🎁
              </li>
            </ul>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Club;
