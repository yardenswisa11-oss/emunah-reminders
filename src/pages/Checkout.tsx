import { useEffect, useRef, useState } from "react";
import { metaTrack, metaPurchase } from "@/lib/metaPixel";
import { Link, useNavigate } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { useCartStore } from "@/stores/cartStore";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import ShopHeader from "@/components/shop/ShopHeader";
import hfdLogo from "@/assets/hfd-logo.png.asset.json";
import PaymentMethods from "@/components/shop/PaymentMethods";
import { ArrowRight, Loader2, ShieldCheck, ShoppingBag, Sparkles, Tag, Gift, X, Check, Crown, UserCheck, Lock, Minus, Plus, Trash2 } from "lucide-react";
import { calcPromo, getCartUnitPrice, PROMO_LABEL, CLUB_PERCENT, LAUNCH_PERCENT } from "@/lib/promo";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { registerClub } from "@/lib/club.functions";
import ClubMailingConsent from "@/components/shop/ClubMailingConsent";

type AppliedCode = {
  code: string;
  type: "discount" | "gift_card";
  amount: number;
  message: string;
  percentOff?: number | null;
  amountOff?: number | null;
};

const Checkout = () => {
  const { items, clearCart, removeItem, updateQuantity } = useCartStore();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [shipping, setShipping] = useState({ flat_rate: 25, free_shipping_threshold: 450 as number | null });
  const [deliveryPreference, setDeliveryPreference] = useState<"registered_mail" | "courier">("courier");
  const [codeInput, setCodeInput] = useState("");
  const [validatingCode, setValidatingCode] = useState(false);
  const [discount, setDiscount] = useState<AppliedCode | null>(null);
  const [giftCard, setGiftCard] = useState<AppliedCode | null>(null);
  const [isClubMember, setIsClubMember] = useState(false);
  const [joiningClub, setJoiningClub] = useState(false);
  const register = useServerFn(registerClub);
  const [clubMailingConsent, setClubMailingConsent] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    zip: "",
    notes: "",
  });
  const [card, setCard] = useState({
    number: "",
    expiry: "",
    cvv: "",
    holder: "",
    holderId: "",
    installments: "1",
  });

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("shipping_settings").select("*").limit(1).maybeSingle();
      if (data) {
        setShipping({
          flat_rate: Number(data.flat_rate),
          free_shipping_threshold: data.free_shipping_threshold ? Number(data.free_shipping_threshold) : null,
        });
      }
    })();
  }, []);

  // Auto-fill from profile when logged in
  useEffect(() => {
    if (!user) return;
    (async () => {
      if (user.email && !form.email) setForm((f) => ({ ...f, email: user.email || "" }));
      const { data: profile } = await supabase
        .from("profiles")
        .select("first_name, last_name")
        .eq("user_id", user.id)
        .maybeSingle();
      if (profile && (profile.first_name || profile.last_name)) {
        setForm((f) =>
          f.name ? f : { ...f, name: `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim() }
        );
      }
    })();
  }, [user]);

  // Club membership is recognised only for a signed-in customer with a
  // confirmed email (the server applies the same rule when placing the order).
  useEffect(() => {
    const myEmail = user?.email?.trim().toLowerCase();
    if (!myEmail) {
      setIsClubMember(false);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data } = await supabase.rpc("am_i_club_member");
      if (cancelled) return;
      const isMember = Boolean(data);
      setIsClubMember(isMember);
      if (!isMember) return;

      // Auto-fill from this member's own most recent order
      const { data: details } = await supabase.rpc("get_club_member_checkout_details", { _email: myEmail });
      if (cancelled || !details || !details.length) return;
      const d = details[0] as { customer_name: string | null; customer_phone: string | null; shipping_address: any };
      const addr = (d.shipping_address || {}) as { address?: string; city?: string; zip?: string };
      let filled = false;
      setForm((f) => {
        const next = { ...f };
        if (!f.email?.trim()) next.email = myEmail;
        if (!f.name?.trim() && d.customer_name) { next.name = d.customer_name; filled = true; }
        if (!f.phone?.trim() && d.customer_phone) { next.phone = d.customer_phone; filled = true; }
        if (!f.address?.trim() && addr.address) { next.address = addr.address; filled = true; }
        if (!f.city?.trim() && addr.city) { next.city = addr.city; filled = true; }
        if (!f.zip?.trim() && addr.zip) { next.zip = addr.zip; filled = true; }
        return next;
      });
      if (filled) {
        toast.success("זיהינו אותך כחברת מועדון ✨", { description: "מילאנו את הפרטים אוטומטית" });
      }
    })();
    return () => { cancelled = true; };
  }, [user?.email]);

  const promo = calcPromo(items);
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (checkoutTracked.current || items.length === 0) return;
    checkoutTracked.current = true;
    // Same cart reopened or refreshed in this visit → not a new checkout start
    const sig = items.map((i) => `${i.variantId}x${i.quantity}`).sort().join(",");
    try {
      if (sessionStorage.getItem("meta_ic") === sig) return;
      sessionStorage.setItem("meta_ic", sig);
    } catch { /* ignore */ }
    metaTrack("InitiateCheckout", {
      content_ids: items.map((i) => i.product.node.id),
      content_type: "product",
      value: Math.round(promo.total * 100) / 100,
      currency: "ILS",
      num_items: items.reduce((n, i) => n + i.quantity, 0),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);
  const originalSubtotal = promo.subtotal;
  // Launch % on launch-category scarves; club % only on the other items (no stacking).
  // Mirrors supabase/functions/_shared/pricing.ts — the server recomputes the real total.
  const promoDiscount = promo.discount;
  const clubDiscount = isClubMember ? Math.round(promo.clubBase * (CLUB_PERCENT / 100) * 100) / 100 : 0;
  const promoSubtotal = Math.max(0, originalSubtotal - promoDiscount);
  // Codes (e.g. WELCOME10) apply only to items outside the launch promo — recomputed live as the cart changes.
  const discountAmount = discount
    ? Math.min(
        promo.codeBase,
        Math.max(
          discount.percentOff ? Math.round(promo.codeBase * (discount.percentOff / 100) * 100) / 100 : 0,
          discount.amountOff ?? 0,
        ),
      )
    : 0;
  const subtotalAfterDiscount = Math.max(0, promoSubtotal - clubDiscount - discountAmount);
  // Free shipping threshold is evaluated after all discounts (incl. gift card).
  const giftCandidate = giftCard?.amount ?? 0;
  const netAfterAllDiscounts = Math.max(0, subtotalAfterDiscount - giftCandidate);
  const freeShip =
    shipping.free_shipping_threshold &&
    netAfterAllDiscounts >= shipping.free_shipping_threshold;
  const shipPrice = freeShip ? 0 : shipping.flat_rate;
  const totalBeforeGift = subtotalAfterDiscount + shipPrice;
  const giftAmount = Math.min(giftCandidate, totalBeforeGift);
  const total = Math.max(0, totalBeforeGift - giftAmount);

  const handleJoinClub = async () => {
    if (!user?.email) {
      navigate("/club");
      return;
    }
    if (!clubMailingConsent) { toast.error("יש לאשר קבלת דיוורים כדי להצטרף למועדון."); return; }
    setJoiningClub(true);
    try {
      const membership = await register({ data: { mailingConsent: clubMailingConsent } });
      if (!form.email) setForm((f) => ({ ...f, email: user.email ?? "" }));
      setIsClubMember(true);
      toast.success(membership.alreadyMember ? "את כבר רשומה במועדון 💛" : "ברוכה הבאה למועדון! 10% הנחה הוחלו 🎉");
      if (membership.emailStatus === "failed") toast.error("ההצטרפות אושרה, אך מייל האישור לא נשלח כרגע. ננסה שוב בכניסה הבאה.");
    } catch (e) {
      toast.error("שגיאה בהצטרפות למועדון", { description: (e as Error).message });
    } finally {
      setJoiningClub(false);
    }
  };

  const applyCode = async () => {
    const code = codeInput.trim().toUpperCase();
    if (!code) return;
    setValidatingCode(true);
    try {
      const { data, error } = await supabase.functions.invoke("validate-promo-code", {
        body: { code, subtotal: promoSubtotal, eligible_subtotal: promo.codeBase, email: form.email || undefined },
      });
      if (error) throw error;
      if (!data?.valid) {
        toast.error(data?.message || "קוד לא תקין");
        return;
      }
      const applied: AppliedCode = {
        code: data.code, type: data.type, amount: Number(data.amount), message: data.message,
        percentOff: data.percent_off ?? null, amountOff: data.amount_off != null ? Number(data.amount_off) : null,
      };
      if (data.type === "gift_card") {
        setGiftCard(applied);
        toast.success("גיפטקארד הוחל!", { description: data.message });
      } else {
        setDiscount(applied);
        toast.success("קוד הנחה הוחל!", { description: data.message });
      }
      setCodeInput("");
    } catch (e) {
      toast.error("שגיאה באימות הקוד");
    } finally {
      setValidatingCode(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (!form.name || !form.email || !form.address || !form.city) {
      toast.error("נא למלא את כל פרטי המשלוח");
      return;
    }
    const cardDigits = card.number.replace(/\D/g, "");
    const cvvDigits = card.cvv.replace(/\D/g, "");
    const idDigits = card.holderId.replace(/\D/g, "");
    if (cardDigits.length < 13 || cardDigits.length > 19) {
      toast.error("מספר כרטיס לא תקין");
      return;
    }
    if (!/^\d{2}\/\d{2}$/.test(card.expiry)) {
      toast.error("תוקף כרטיס צריך להיות בפורמט MM/YY");
      return;
    }
    if (cvvDigits.length < 3) {
      toast.error("קוד CVV לא תקין");
      return;
    }
    if (!card.holder.trim()) {
      toast.error("נא להזין שם בעל הכרטיס");
      return;
    }
    if (idDigits.length < 5) {
      toast.error("נא להזין תעודת זהות של בעל הכרטיס");
      return;
    }
    setSubmitting(true);
    try {
      // The server recalculates every price, discount and shipping fee from
      // the store's data, saves the order and sends the emails.
      const { data, error } = await supabase.functions.invoke("place-order", {
        body: {
          items: items.map((i) => ({
            product_id: i.product.node.id,
            variant_id: i.variantId,
            quantity: i.quantity,
          })),
          customer: {
            name: form.name,
            email: form.email,
            phone: form.phone,
            address: form.address,
            city: form.city,
            zip: form.zip,
            notes: form.notes,
          },
          delivery_preference: deliveryPreference,
          discount_code: discount?.code,
          gift_card_code: giftCard?.code,
          card: {
            number: cardDigits,
            expiry: card.expiry,
            cvv: cvvDigits,
            holder: card.holder.trim(),
            holder_id: idDigits,
            installments: card.installments,
          },
        },
      });
      if (error || !data?.ok) {
        let message = data?.error as string | undefined;
        const ctx = (error as any)?.context;
        if (!message && ctx && typeof ctx.json === "function") {
          try { message = (await ctx.json())?.error; } catch { /* ignore */ }
        }
        toast.error("שגיאה ביצירת ההזמנה", { description: message || "נא לנסות שוב או ליצור קשר." });
        return;
      }

      metaPurchase(data.order_number, Number(data.total) || 0, items.reduce((n, i) => n + i.quantity, 0));
      clearCart();
      navigate(`/order-success?order=${data.order_number}&status=pending`);
      return;

    } catch (err) {
      toast.error("שגיאה ביצירת ההזמנה", { description: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <ShopHeader />
        <div className="max-w-md mx-auto py-20 px-4 text-center" dir="rtl">
          <ShoppingBag className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <h1 className="text-2xl font-shop font-bold mb-2">העגלה ריקה</h1>
          <p className="text-muted-foreground mb-6">חזרי לחנות כדי להוסיף מוצרים.</p>
          <Button asChild className="bg-gradient-gold text-black font-bold">
            <Link to="/shop">לחנות</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <ShopHeader />
      <main dir="rtl" className="max-w-5xl mx-auto px-4 py-8 overflow-x-hidden">
        <div className="mb-6">
          <Button asChild variant="ghost" className="gap-2">
            <Link to="/shop">
              <ArrowRight className="h-4 w-4" />
              חזרה לחנות
            </Link>
          </Button>
        </div>
        <h1 className="font-shop text-3xl font-bold text-warm-white mb-4">קופה</h1>

        {/* Trust bar */}
        <div className="mb-6 rounded-xl border border-gold/30 bg-gradient-to-l from-gold/10 via-black/40 to-black/40 p-3 sm:p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 px-2.5 py-1">
              <Lock className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-[11px] font-bold text-emerald-300">חיבור מאובטח SSL 256-bit</span>
            </div>
            <span className="text-[11px] text-warm-white/60">https://bemunashlema.co.il</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-warm-white/80">
            <div className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-gold shrink-0" /><span>הצפנת AES-256</span></div>
            <div className="flex items-center gap-1.5"><Lock className="h-3.5 w-3.5 text-gold shrink-0" /><span>תואם תקן PCI-DSS</span></div>
            <div className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-gold shrink-0" /><span>ללא שמירת פרטי אשראי</span></div>
            <div className="flex items-center gap-1.5"><UserCheck className="h-3.5 w-3.5 text-gold shrink-0" /><span>אחריות מלאה ללקוחה</span></div>
          </div>
        </div>

        <form onSubmit={submit} className="max-w-3xl mx-auto space-y-6">
          <div className="space-y-4">

            {/* Club member status / join banner */}
            {isClubMember ? (
              <Card className="p-4 border-gold bg-gradient-to-l from-gold/15 to-transparent flex items-center gap-3">
                <Crown className="h-6 w-6 text-gold shrink-0" />
                <div className="flex-1">
                  <p className="font-bold text-gold text-sm">חברת מועדון מזוהה ✨</p>
                  <p className="text-xs text-warm-white/80">{CLUB_PERCENT}% הנחה על מוצרים שאינם במבצע ההשקה — ללא כפל הנחות</p>
                </div>
              </Card>
            ) : (
              <Card className="p-4 border-gold/50 bg-gradient-to-l from-gold/10 to-transparent space-y-3">
                <div className="flex items-center gap-2">
                  <Crown className="h-5 w-5 text-gold" />
                  <p className="font-bold text-gold text-sm">הצטרפי למועדון וקבלי 10% הנחה על ההזמנה!</p>
                </div>
                {user ? (
                  <div className="space-y-3">
                  <ClubMailingConsent id="checkout-club-mailing" checked={clubMailingConsent} onChange={setClubMailingConsent} />
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-warm-white/80" dir="ltr">{user.email}</p>
                    <Button
                      type="button"
                      onClick={handleJoinClub}
                      disabled={joiningClub || !clubMailingConsent}
                      size="sm"
                      className="bg-gradient-gold text-black font-bold whitespace-nowrap"
                    >
                      {joiningClub ? <Loader2 className="h-4 w-4 animate-spin" /> : "הצטרפי 10% הנחה"}
                    </Button>
                  </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-warm-white/80">ההנחה ניתנת לחברות מועדון מחוברות לחשבון</p>
                    <Button asChild size="sm" className="bg-gradient-gold text-black font-bold whitespace-nowrap">
                      <Link to="/club">הצטרפות במייל</Link>
                    </Button>
                  </div>
                )}
              </Card>
            )}

            {!user && (
              <Card className="p-4 border-gold/30 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm">
                  <UserCheck className="h-4 w-4 text-gold" />
                  <span>כבר חברת מועדון? היכנסי לחשבון למילוי מהיר</span>
                </div>
                <Button asChild type="button" size="sm" variant="outline" className="border-gold/50 text-gold">
                  <Link to="/club">כניסה במייל</Link>
                </Button>
              </Card>
            )}

            <Card className="p-5 border-gold/30 space-y-4">
              <h2 className="font-shop text-lg font-bold text-gold">פרטי הלקוח</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label>שם מלא *</Label>
                  <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div>
                  <Label>טלפון</Label>
                  <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} dir="ltr" />
                </div>
                <div className="sm:col-span-2">
                  <Label>אימייל *</Label>
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    dir="ltr"
                    required
                  />
                </div>
              </div>
            </Card>

            <Card className="p-5 border-gold/30 space-y-4">
              <h2 className="font-shop text-lg font-bold text-gold">כתובת למשלוח</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <Label>רחוב ומספר *</Label>
                  <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required />
                </div>
                <div>
                  <Label>עיר *</Label>
                  <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required />
                </div>
                <div>
                  <Label>מיקוד</Label>
                  <Input value={form.zip} onChange={(e) => setForm({ ...form, zip: e.target.value })} />
                </div>
              </div>

              <div className="rounded-xl border-2 border-gold/40 bg-gradient-to-l from-gold/10 via-black/40 to-black/40 p-4">
                <div className="flex items-center gap-4">
                  <img
                    src={hfdLogo.url}
                    alt="HFD - חברת שליחויות"
                    className="h-24 w-auto bg-white rounded-lg px-3 py-2 shadow-lg shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-base font-extrabold text-warm-white">משלוח עד הבית עם שליח</span>
                      <span className="text-lg font-extrabold text-gold">₪35</span>
                    </div>
                    <p className="text-sm font-bold text-gold mt-1">
                      נשלח באמצעות HFD — חברת שליחויות מהירה ואמינה
                    </p>
                    <p className="text-xs text-warm-white/75 mt-1">
                      משלוח לכל הארץ · עד 7 ימי עסקים · חינם מעל 450 ₪
                    </p>
                  </div>
                </div>
              </div>



              <div>
                <Label>הערות להזמנה</Label>
                <Textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="הוראות לשליח, מתנה, וכו'"
                />
              </div>
            </Card>
          </div>

          {/* Products summary with images — appears right after address */}
          <Card className="p-5 border-gold/30 space-y-3">
            <h2 className="font-shop text-lg font-bold text-gold">המוצרים שלך ({items.length})</h2>
            <div className="grid gap-3">
              {items.map((i) => (
                <div key={i.variantId} className="flex gap-3 items-center rounded-lg border border-gold/15 bg-black/30 p-2">
                  <div className="w-20 h-20 rounded-lg bg-secondary/20 overflow-hidden shrink-0 border border-gold/20">
                    {i.product.node.images.edges[0]?.node && (
                      <img
                        src={i.product.node.images.edges[0].node.url}
                        alt={i.product.node.title}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-shop font-semibold text-warm-white truncate">{i.product.node.title}</p>
                      <button
                        type="button"
                        onClick={() => removeItem(i.variantId)}
                        aria-label="הסירי מהעגלה"
                        className="text-warm-white/50 hover:text-red-400 transition-colors shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    {i.variantTitle && i.variantTitle !== "Default" && (
                      <p className="text-xs text-warm-white/70">{i.variantTitle}</p>
                    )}
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <div className="inline-flex items-center gap-1 rounded-md border border-gold/30 bg-black/40">
                        <button
                          type="button"
                          onClick={() => updateQuantity(i.variantId, i.quantity - 1)}
                          className="h-7 w-7 flex items-center justify-center text-gold hover:bg-gold/10"
                          aria-label="הפחיתי כמות"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-7 text-center text-sm text-warm-white">{i.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(i.variantId, i.quantity + 1)}
                          className="h-7 w-7 flex items-center justify-center text-gold hover:bg-gold/10"
                          aria-label="הוסיפי כמות"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      {(() => {
                        const { now, was } = getCartUnitPrice(i);
                        return (
                          <p className="text-sm text-gold font-bold">
                            ₪{now.toFixed(0)} ליחידה
                            {was != null && (
                              <span className="mr-1.5 text-xs font-normal text-warm-white/55 line-through">₪{was.toFixed(0)}</span>
                            )}
                          </p>
                        );
                      })()}
                    </div>
                  </div>
                  <div className="text-gold font-extrabold text-base whitespace-nowrap self-center">
                    ₪{(i.quantity * getCartUnitPrice(i).now).toFixed(0)}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <div className="space-y-4">

            <Card className="p-5 border-gold/40 space-y-4 relative overflow-hidden">

              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-gold to-emerald-500" />
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-400/40">
                    <ShieldCheck className="h-5 w-5 text-emerald-400" />
                  </div>
                  <h2 className="font-shop text-lg font-bold text-gold">תשלום מאובטח בכרטיס אשראי</h2>
                </div>
                <div className="flex items-center gap-1.5 rounded-full bg-black/50 border border-gold/30 px-2.5 py-1">
                  <Lock className="h-3 w-3 text-emerald-400" />
                  <span className="text-[10px] font-bold text-warm-white/90">מוצפן</span>
                </div>
              </div>
              <div className="rounded-lg border border-emerald-400/20 bg-emerald-500/5 p-3">
                <p className="text-xs text-warm-white/90 leading-relaxed flex items-start gap-2">
                  <Lock className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>פרטי האשראי מועברים בערוץ מוצפן (SSL/TLS + AES-256) ואינם נשמרים במערכת או בדאטהבייס. משמשים לחיוב חד־פעמי במסוף מאובטח ונמחקים מיד לאחר הסליקה.</span>
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <Label>שם בעל הכרטיס *</Label>
                  <Input
                    value={card.holder}
                    onChange={(e) => setCard({ ...card, holder: e.target.value })}
                    autoComplete="cc-name"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label>מספר כרטיס *</Label>
                  <Input
                    value={card.number}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "").slice(0, 19);
                      const formatted = digits.replace(/(.{4})/g, "$1 ").trim();
                      setCard({ ...card, number: formatted });
                    }}
                    placeholder="0000 0000 0000 0000"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    dir="ltr"
                    required
                  />
                </div>
                <div>
                  <Label>תוקף (MM/YY) *</Label>
                  <Input
                    value={card.expiry}
                    onChange={(e) => {
                      const d = e.target.value.replace(/\D/g, "").slice(0, 4);
                      const formatted = d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
                      setCard({ ...card, expiry: formatted });
                    }}
                    placeholder="MM/YY"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    dir="ltr"
                    maxLength={5}
                    required
                  />
                </div>
                <div>
                  <Label>CVV *</Label>
                  <Input
                    value={card.cvv}
                    onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) })}
                    placeholder="123"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    dir="ltr"
                    maxLength={4}
                    required
                  />
                </div>
                <div>
                  <Label>ת"ז בעל הכרטיס *</Label>
                  <Input
                    value={card.holderId}
                    onChange={(e) => setCard({ ...card, holderId: e.target.value.replace(/\D/g, "").slice(0, 9) })}
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={9}
                    required
                  />
                </div>
                <div>
                  <Label>מספר תשלומים</Label>
                  <select
                    value={card.installments}
                    onChange={(e) => setCard({ ...card, installments: e.target.value })}
                    className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                    dir="ltr"
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={String(n)}>{n}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-warm-white/60 bg-black/30 rounded-md p-2">
                <Lock className="h-3.5 w-3.5 text-gold shrink-0" />
                <span>פרטי הכרטיס מועברים בערוץ מאובטח ואינם נשמרים בשרת.</span>
              </div>
            </Card>

            <PaymentMethods />
          </div>


          {/* Totals + submit — appears at end after payment */}
          <div>
            <Card className="p-5 border-gold/30 space-y-4">
              <h2 className="font-shop text-lg font-bold text-gold">סיכום ותשלום</h2>

              <div className="border-t border-gold/20 pt-3 text-sm space-y-1">
                <div className="flex justify-between"><span>סכום ביניים</span><span>₪{originalSubtotal.toFixed(0)}</span></div>

                {promoDiscount > 0 && (
                  <div className="rounded-md border border-gold/40 bg-gradient-to-l from-gold/10 to-transparent p-2 my-2">
                    <div className="flex items-center gap-1.5 text-gold font-bold">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span className="text-xs">{PROMO_LABEL}</span>
                    </div>
                    <div className="flex justify-between text-gold mt-1">
                      <span>הנחת השקה {LAUNCH_PERCENT}% ({promo.quantity} מטפחות)</span>
                      <span>-₪{promoDiscount.toFixed(0)}</span>
                    </div>
                  </div>
                )}

                {/* Promo / Gift card input */}
                <div className="border-t border-gold/20 pt-3 space-y-2">
                  {!discount && !giftCard && (
                    <>
                      <Label className="text-gold text-xs flex items-center gap-1">
                        <Tag className="h-3 w-3" /> קוד הנחה / גיפטקארד
                      </Label>
                      <div className="flex gap-1.5">
                        <Input
                          value={codeInput}
                          onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyCode(); } }}
                          placeholder="קופון אישי / GIFT-XXXX"
                          maxLength={50}
                          className="h-9 text-sm uppercase tracking-wider"
                        />
                        <Button
                          type="button" size="sm" variant="outline"
                          disabled={validatingCode || !codeInput.trim()}
                          onClick={applyCode}
                          className="h-9 px-3 border-gold/50 text-gold"
                        >
                          {validatingCode ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "החלי"}
                        </Button>
                      </div>
                    </>
                  )}
                  {discount && (
                    <div className="rounded-md border border-gold/40 bg-gold/5 p-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <Check className="h-3.5 w-3.5 text-gold shrink-0" />
                        <div>
                          <div className="font-bold text-gold">{discount.code}</div>
                          <div className="text-warm-white/70">{discount.message}</div>
                        </div>
                      </div>
                      <button type="button" onClick={() => setDiscount(null)} className="text-warm-white/50 hover:text-warm-white">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                  {giftCard && (
                    <div className="rounded-md border border-gold/40 bg-gold/5 p-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <Gift className="h-3.5 w-3.5 text-gold shrink-0" />
                        <div>
                          <div className="font-bold text-gold">{giftCard.code}</div>
                          <div className="text-warm-white/70">{giftCard.message}</div>
                        </div>
                      </div>
                      <button type="button" onClick={() => setGiftCard(null)} className="text-warm-white/50 hover:text-warm-white">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                {clubDiscount > 0 && (
                  <div className="flex justify-between text-gold">
                    <span className="flex items-center gap-1"><Crown className="h-3 w-3" /> חברת מועדון ({CLUB_PERCENT}%)</span>
                    <span>-₪{clubDiscount.toFixed(0)}</span>
                  </div>
                )}
                {discountAmount > 0 && (
                  <div className="flex justify-between text-gold">
                    <span>הנחה ({discount?.code})</span>
                    <span>-₪{discountAmount.toFixed(0)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>משלוח</span>
                  <span>{freeShip ? "חינם 🎉" : `₪${shipPrice.toFixed(0)}`}</span>
                </div>
                {giftAmount > 0 && (
                  <div className="flex justify-between text-gold">
                    <span>גיפטקארד ({giftCard?.code})</span>
                    <span>-₪{giftAmount.toFixed(0)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-gold pt-2 text-base">
                  <span>סה"כ לתשלום</span>
                  <span>₪{total.toFixed(0)}</span>
                </div>
              </div>

              <Button
                type="submit"
                disabled={submitting}
                size="lg"
                className="w-full bg-gradient-gold text-black font-bold shadow-gold-lg"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Lock className="h-4 w-4 ml-2" />
                    שליחת הזמנה מאובטחת
                  </>
                )}
              </Button>

              <div className="rounded-lg bg-black/40 border border-gold/20 p-3 space-y-2">
                <div className="flex items-center gap-2 text-[11px] text-warm-white/90">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>העסקה מאובטחת בהצפנת SSL 256-bit</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-warm-white/90">
                  <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>החזר כספי מלא תוך 14 יום</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-warm-white/90">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>שירות לקוחות אישי בטלפון וב־WhatsApp</span>
                </div>
              </div>
            </Card>
          </div>
        </form>
      </main>
    </div>
  );
};

export default Checkout;
