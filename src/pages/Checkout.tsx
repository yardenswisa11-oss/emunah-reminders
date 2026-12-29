import { useEffect, useRef, useState } from "react";
import { metaTrack, metaPurchase } from "@/lib/metaPixel";
import { trackGoogleAdsOrderCompleted, trackGoogleAdsWhatsAppCheckout } from "@/lib/googleAds";
import { currentAffiliateCampaign, currentAffiliateRef } from "@/lib/affiliate";
import { hostedPaymentContactSchema } from "@/lib/hostedPayment";
import { loadCheckoutDetailsFor, saveCheckoutDetails } from "@/lib/savedCheckoutDetails";
import { customerToOwnerLink } from "../../supabase/functions/_shared/whatsappLinks";
import { Link, useNavigate } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { useCartStore } from "@/stores/cartStore";
import { useQuickPurchaseStore } from "@/stores/quickPurchaseStore";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import ShopHeader from "@/components/shop/ShopHeader";
import hfdLogo from "@/assets/hfd-logo.png.asset.json";
import HostedPaymentContactFields from "@/components/shop/HostedPaymentContactFields";
import { canSubmitCheckout } from "@/lib/checkoutAvailability";
import GiftCardCheckout from "@/components/shop/GiftCardCheckout";
import { useSearchParams } from "@/lib/router-compat";
import { ArrowRight, Loader2, ShieldCheck, ShoppingBag, Sparkles, Tag, Gift, X, Check, Crown, UserCheck, Lock, Minus, Plus, Trash2 } from "lucide-react";
import { calcPromo, getCartUnitPrice, PROMO_LABEL, CLUB_PERCENT, LAUNCH_PERCENT } from "@/lib/promo";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import CheckoutClubAccess from "@/components/shop/CheckoutClubAccess";
import { checkFirstPurchaseClubDiscount } from "@/lib/clubDiscount.functions";
import { clubDiscountEmailSchema } from "@/lib/clubDiscount";
import { getVariantImageUrl } from "@/lib/shopify";
import { DEFAULT_FREE_SHIPPING_THRESHOLD } from "@/lib/shipping";
import FreeShippingBar from "@/components/shop/FreeShippingBar";
import WhatsAppIcon from "@/components/shop/WhatsAppIcon";

import { couponSubtotal, clubCouponOverlap, withoutDoubleDiscount } from "../../supabase/functions/_shared/pricing";

type AppliedCode = {
  code: string;
  type: "discount" | "gift_card";
  amount: number;
  message: string;
  discountScope?: string;
  percentOff?: number | null;
  amountOff?: number | null;
};

const Checkout = () => {
  const [params] = useSearchParams();
  if (/^"?1"?$/.test(params.get("gift") ?? "")) return <GiftCardCheckout />;
  return <CartCheckout />;
};

const CartCheckout = () => {
  const [params] = useSearchParams();
  const quick = /^"?1"?$/.test(params.get("quick") ?? "");
  const cart = useCartStore();
  const quickPurchase = useQuickPurchaseStore();
  const { items, removeItem, updateQuantity } = quick ? quickPurchase : cart;
  const clearCart = quick ? quickPurchase.clear : cart.clearCart;
  useEffect(() => { void useQuickPurchaseStore.persist.rehydrate(); }, []);
  const [submitting, setSubmitting] = useState(false);
  // One key per checkout visit: a repeated send never creates a second order.
  const requestKeyRef = useRef<string | null>(null);
  const whatsappAfterSubmitRef = useRef(false);
  const { user, session } = useAuth();
  const navigate = useNavigate();
  const [shipping, setShipping] = useState({ flat_rate: 25, free_shipping_threshold: DEFAULT_FREE_SHIPPING_THRESHOLD as number | null });
  const [codeInput, setCodeInput] = useState("");
  const [validatingCode, setValidatingCode] = useState(false);
  const [discount, setDiscount] = useState<AppliedCode | null>(null);
  const [giftCard, setGiftCard] = useState<AppliedCode | null>(null);
  const checkClubDiscount = useServerFn(checkFirstPurchaseClubDiscount);
  const [eligibleClubEmail, setEligibleClubEmail] = useState("");
  const [checkedClubEmail, setCheckedClubEmail] = useState("");
  const [clubCheckError, setClubCheckError] = useState("");
  const [clubCheckVersion, setClubCheckVersion] = useState(0);
  const [checkingClub, setCheckingClub] = useState(false);
  const [clubOpen, setClubOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    zip: "",
    notes: "",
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

  const normalizedEmail = form.email.trim().toLowerCase();
  const isClubMember = normalizedEmail !== "" && eligibleClubEmail === normalizedEmail && user?.email?.trim().toLowerCase() === normalizedEmail;
  const clubChecked = normalizedEmail !== "" && checkedClubEmail === normalizedEmail;

  useEffect(() => {
    let cancelled = false;
    setEligibleClubEmail("");
    setCheckedClubEmail("");
    setClubCheckError("");
    const parsedEmail = clubDiscountEmailSchema.safeParse(form.email);
    setCheckingClub(false);
    if (!parsedEmail.success || user?.email?.trim().toLowerCase() !== parsedEmail.data) return;
    setCheckingClub(true);
    const timer = setTimeout(async () => {
      try {
        const result = await checkClubDiscount({ data: { email: parsedEmail.data } });
        if (cancelled) return;
        setEligibleClubEmail(result.eligible ? parsedEmail.data : "");
        setCheckedClubEmail(result.verified ? parsedEmail.data : "");
      } catch (error) {
        if (!cancelled) setClubCheckError(error instanceof Error ? error.message : "לא ניתן לבדוק את ההנחה כרגע.");
      } finally { if (!cancelled) setCheckingClub(false); }
    }, 600);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [form.email, clubCheckVersion, checkClubDiscount, user?.email, session?.access_token]);

  // Returning shopper on her own device: fill every empty field once her email
  // matches the details this device saved after her last order.
  useEffect(() => {
    const saved = loadCheckoutDetailsFor(localStorage, normalizedEmail);
    if (!saved) return;
    let filled = false;
    setForm((f) => {
      const next = { ...f };
      for (const key of ["name", "phone", "address", "city", "zip"] as const) {
        if (!f[key].trim() && saved[key]) { next[key] = saved[key]; filled = true; }
      }
      return filled ? next : f;
    });
    if (filled) toast.success("מילאנו עבורך את הפרטים מההזמנה הקודמת ✨");
  }, [normalizedEmail]);

  // Saved customer details still require the customer's own verified session.
  // Entering a member email alone never signs in or grants a discount.
  useEffect(() => {
    const myEmail = user?.email?.trim().toLowerCase();
    if (!myEmail) {
      return;
    }
    let cancelled = false;
    (async () => {
      const { data } = await supabase.rpc("am_i_club_member");
      if (cancelled) return;
      const isMember = Boolean(data);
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
  const rawClubDiscount = isClubMember ? Math.round(promo.clubBase * (CLUB_PERCENT / 100) * 100) / 100 : 0;
  const promoSubtotal = Math.max(0, originalSubtotal - promoDiscount);
  const codeBase = couponSubtotal(promo.codeBase, promo.launchBase, discount?.discountScope, promo.volumeBase);
  // Recompute the selected coupon scope as quantities change.
  const rawDiscountAmount = discount
    ? Math.min(
        codeBase,
        Math.max(
          discount.percentOff ? Math.round(codeBase * (discount.percentOff / 100) * 100) / 100 : 0,
          discount.amountOff ?? 0,
        ),
      )
    : 0;
  // No double discount: where the club and a coupon cover the same items, only the larger saving stays.
  const { clubDiscount, codeDiscount: discountAmount } = withoutDoubleDiscount(
    rawClubDiscount, rawDiscountAmount, clubCouponOverlap(promo.codeBase, discount?.discountScope, promo.volumeBase), codeBase);
  const anyDiscount = promoDiscount + clubDiscount + discountAmount > 0;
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

  const applyCode = async () => {
    const code = codeInput.trim().toUpperCase();
    if (!code) return;
    setValidatingCode(true);
    try {
      const { data, error } = await supabase.functions.invoke("validate-promo-code", {
        body: { code, subtotal: promoSubtotal, eligible_subtotal: promo.codeBase, volume_subtotal: promo.volumeBase, launch_subtotal: promo.launchBase, email: form.email || undefined },
      });
      if (error) throw error;
      if (!data?.valid) {
        toast.error(data?.message || "קוד לא תקין");
        return;
      }
      const applied: AppliedCode = {
        code: data.code, type: data.type, amount: Number(data.amount), message: data.message,
        discountScope: data.discount_scope ?? "non_launch",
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
    const openWhatsApp = whatsappAfterSubmitRef.current;
    whatsappAfterSubmitRef.current = false;
    if (!canSubmitCheckout("order") || items.length === 0 || submitting) return;
    const contact = hostedPaymentContactSchema.safeParse(form);
    if (!contact.success) {
      toast.error(contact.error.issues[0]?.message ?? "נא למלא שם, מייל וטלפון");
      return;
    }
    if (!form.address.trim() || !form.city.trim()) {
      toast.error("נא למלא את כל פרטי המשלוח");
      return;
    }
    setSubmitting(true);
    requestKeyRef.current ??= crypto.randomUUID();
    try {
      // The server recalculates every price, discount and shipping fee from
      // the store's data, saves the unpaid order and notifies the owner.
      const { data, error } = await supabase.functions.invoke("place-order", {
        body: {
          items: items.map((i) => ({ product_id: i.product.node.id, variant_id: i.variantId, quantity: i.quantity })),
          customer: { ...contact.data, address: form.address, city: form.city, zip: form.zip, notes: form.notes },
          expected_club_discount: clubDiscount,
          claim_club_discount: isClubMember,
          discount_code: discount?.code,
          gift_card_code: giftCard?.code,
          request_key: requestKeyRef.current,
          affiliate_ref: currentAffiliateRef() ?? undefined,
          affiliate_campaign: currentAffiliateCampaign() ?? undefined,
        },
      });
      if (error || !data?.ok) {
        let message = data?.error as string | undefined;
        const ctx = (error as any)?.context;
        if (!message && ctx && typeof ctx.json === "function") {
          try { message = (await ctx.json())?.error; } catch { /* ignore */ }
        }
        toast.error("שגיאה ביצירת ההזמנה", { description: message || "נא לנסות שוב או ליצור קשר." });
        setClubCheckVersion((version) => version + 1);
        return;
      }
      const orderNumber = String(data.order_number);
      const totalAmount = Number(data.total);
      const orderTotal = Number.isFinite(totalAmount) ? totalAmount : 0;
      void trackGoogleAdsOrderCompleted(data);
      void trackGoogleAdsWhatsAppCheckout(orderNumber, totalAmount);
      const whatsappUrl = customerToOwnerLink({
        orderNumber, customerName: contact.data.name, customerPhone: contact.data.phone, total: orderTotal,
        address: `${form.address}, ${form.city}`,
        items: items.map((i) => ({ title: i.product.node.title, variantTitle: i.variantTitle, quantity: i.quantity })),
      });
      try { sessionStorage.setItem("order_whatsapp", JSON.stringify({ n: orderNumber, url: whatsappUrl, total: orderTotal })); } catch { /* ignore */ }
      if (openWhatsApp) {
        try { window.open(whatsappUrl, "_blank", "noopener,noreferrer"); } catch { /* the receipt page keeps the manual button available */ }
      }
      saveCheckoutDetails(localStorage, { ...contact.data, address: form.address, city: form.city, zip: form.zip });
      metaPurchase(data.order_number, orderTotal, items.reduce((n, i) => n + i.quantity, 0));
      clearCart();
      navigate(`/order-success?n=${orderNumber}&pending=1`);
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

        <div role="status" className="mb-6 flex items-start gap-3 border-y border-border py-4 text-muted-foreground">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
          <p className="text-sm">תשלום מהיר ומאובטח ב-Bit, Apple Pay או אשראי בלחיצה — ללא צורך בהקלדת פרטי כרטיס באתר. בסיום ההזמנה תועברי מיד לוואטסאפ לקבלת קישור התשלום תוך דקה.</p>
        </div>

        <FreeShippingBar total={netAfterAllDiscounts} threshold={shipping.free_shipping_threshold} className="mb-6" />

        <form onSubmit={submit} className="max-w-3xl mx-auto space-y-6">
          <div className="space-y-4">

            {/* Club member status / join banner */}
            {isClubMember ? (
              <Card className="p-4 border-gold bg-gradient-to-l from-gold/15 to-transparent flex items-center gap-3">
                <Crown className="h-6 w-6 text-gold shrink-0" />
                <div className="flex-1">
                  <p className="font-bold text-gold text-sm">חברת מועדון מזוהה ✨</p>
                  <p className="text-xs text-warm-white/80">{CLUB_PERCENT}% הנחה לקנייה הראשונה על מוצרים שאינם במבצע — בלי כפל הנחות עם מבצע או קופון</p>
                </div>
              </Card>
            ) : (
              <div className="rounded-lg border border-gold/30 px-4 py-3 space-y-3">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                  <p className="min-w-0 text-sm text-warm-white/90">
                    <Crown className="inline h-4 w-4 text-gold ml-1.5" />
                    חברת מועדון? הכנסי לקבלת ההנחה. אם לא — פשוט מלאי את הפרטים למטה.
                  </p>
                  <Button type="button" size="sm" variant="outline" aria-expanded={clubOpen}
                    onClick={() => setClubOpen((open) => !open)} className="shrink-0 border-gold/50 text-gold">
                    {clubOpen ? "סגירה" : "כניסת חברות"}
                  </Button>
                </div>
                {clubOpen && (
                  <CheckoutClubAccess email={form.email} onEmailChange={(email) => setForm((current) => ({ ...current, email }))}
                    onVerified={() => setClubCheckVersion((version) => version + 1)} checking={checkingClub} checked={clubChecked} error={clubCheckError} />
                )}
              </div>
            )}



            <Card className="p-5 border-gold/30 space-y-4">
              <h2 className="font-shop text-lg font-bold text-gold">פרטי הלקוח</h2>
              <HostedPaymentContactFields value={form} onChange={(contact) => setForm((current) => ({ ...current, ...contact }))} />
              {checkingClub && <p role="status" className="text-xs text-muted-foreground">בודקת זכאות להנחת מועדון…</p>}
              {clubCheckError && <div className="flex items-center gap-2"><p role="alert" className="text-xs text-destructive">{clubCheckError}</p><Button type="button" size="sm" variant="ghost" onClick={() => setClubCheckVersion((version) => version + 1)}>נסי שוב</Button></div>}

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
                      משלוח לכל הארץ · עד 7 ימי עסקים · חינם מעל 350 ₪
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
            <div className="grid grid-cols-1 gap-3">
              {items.map((i) => (
                <div key={i.variantId} className="rounded-lg border border-gold/15 bg-black/30 p-2">
                  <div className="flex items-start gap-3">
                    <div className="w-20 h-20 rounded-lg bg-secondary/20 overflow-hidden shrink-0 border border-gold/20">
                      {getVariantImageUrl(i.product.node, i.variantId) && (
                        <img
                          src={getVariantImageUrl(i.product.node, i.variantId)}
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
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                        <div className="inline-flex shrink-0 items-center gap-1 rounded-md border border-gold/30 bg-black/40">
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
                        <div className="flex flex-col gap-0.5 text-left">
                          <p className="text-gold font-extrabold text-base whitespace-nowrap">
                            ₪{(i.quantity * getCartUnitPrice(i, promo.bogoFreeQuantity > 0).now).toFixed(0)}
                          </p>
                          {(() => {
                            const { now, was } = getCartUnitPrice(i, promo.bogoFreeQuantity > 0);
                            return (
                              <p className="text-xs text-gold font-bold whitespace-nowrap">
                                ₪{now.toFixed(0)} ליחידה
                                {was != null && (
                                  <span className="mr-1.5 font-normal text-warm-white/55 line-through">₪{was.toFixed(0)}</span>
                                )}
                              </p>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Totals + submit — appears at end after payment */}
          <div>
            <Card className="p-5 border-gold/30 space-y-4">
              <h2 className="font-shop text-lg font-bold text-gold">סיכום ותשלום</h2>

              <div className="border-t border-gold/20 pt-3 text-sm space-y-1">
                <div className="flex justify-between"><span>סכום ביניים</span><span>₪{originalSubtotal.toFixed(0)}</span></div>

                {promo.launchDiscount > 0 && (
                  <div className="rounded-md border border-gold/40 bg-gradient-to-l from-gold/10 to-transparent p-2 my-2">
                    <div className="flex items-center gap-1.5 text-gold font-bold">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span className="text-xs">{PROMO_LABEL}</span>
                    </div>
                    <div className="flex justify-between text-gold mt-1">
                      <span>הנחת השקה {LAUNCH_PERCENT}% ({promo.quantity} מטפחות)</span>
                      <span>-₪{promo.launchDiscount.toFixed(0)}</span>
                    </div>
                  </div>
                )}

                {promo.bogoFreeQuantity > 0 && (
                  <div className="rounded-md border border-gold/40 bg-gold/10 p-2 my-2 text-gold">
                    <div className="flex justify-between font-bold">
                      <span>מבצע 2+1 · {promo.bogoFreeQuantity} מטפחות במתנה</span>
                      <span>-₪{promo.bogoDiscount.toFixed(0)}</span>
                    </div>
                    <p className="text-xs mt-1">יומיום ומרובעות יחד · הזולה במתנה · ללא כפל הנחות</p>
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
                    <span className="flex items-center gap-1"><Crown className="h-3 w-3" /> הנחת מועדון לקנייה הראשונה ({CLUB_PERCENT}%)</span>
                    <span>-₪{clubDiscount.toFixed(2)}</span>
                  </div>
                )}
                {discountAmount > 0 && (
                  <div className="flex justify-between text-gold">
                    <span>הנחה ({discount?.code})</span>
                    <span>-₪{discountAmount.toFixed(2)}</span>
                  </div>
                )}
                {anyDiscount && (
                  <div className="flex justify-between border-t border-gold/20 pt-2 font-bold text-warm-white">
                    <span>סכום ביניים אחרי הנחה</span>
                    <span>₪{subtotalAfterDiscount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>משלוח</span>
                  <span>{freeShip ? "חינם 🎉" : `₪${shipPrice.toFixed(0)}`}</span>
                </div>
                {giftAmount > 0 && (
                  <div className="flex justify-between text-gold">
                    <span>גיפטקארד ({giftCard?.code})</span>
                    <span>-₪{giftAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-gold pt-2 text-base">
                  <span>סה"כ לתשלום</span>
                  <span>₪{total.toFixed(2)}</span>
                </div>
              </div>

              <Button
                type="submit"
                disabled={submitting}
                onClick={() => { whatsappAfterSubmitRef.current = false; }}
                size="lg"
                className="w-full bg-gradient-gold text-black font-bold shadow-gold-lg"
              >
                {submitting ? <Loader2 className="h-4 w-4 ml-2 animate-spin" /> : <Lock className="h-4 w-4 ml-2" />}
                {submitting ? "שולחת את ההזמנה..." : "שליחת הזמנה וקבלת קישור לתשלום"}
              </Button>

              <Button
                type="submit"
                disabled={submitting}
                onClick={() => { whatsappAfterSubmitRef.current = true; }}
                size="lg"
                className="w-full whitespace-normal bg-whatsapp text-whatsapp-foreground font-bold hover:bg-whatsapp/90"
              >
                <WhatsAppIcon className="ml-2 h-5 w-5 shrink-0" />
                להמשך ותשלום מהיר ב-Bit בוואטסאפ
              </Button>

              <div className="rounded-lg bg-black/40 border border-gold/20 p-3 space-y-2">
                <div className="flex items-center gap-2 text-[11px] text-warm-white/90">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>ללא הזנת פרטי אשראי באתר</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-warm-white/90">
                  <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <Link to="/returns" className="underline decoration-gold/60 underline-offset-2 hover:text-gold">
                    ביטולים והחזרות בהתאם למדיניות ההחזרות
                  </Link>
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
