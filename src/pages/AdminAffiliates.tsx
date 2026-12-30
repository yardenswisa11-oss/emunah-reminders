import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "@/lib/router-compat";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowRight, Copy, Loader2, Megaphone, Plus, RotateCcw } from "lucide-react";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import type { Tables } from "@/integrations/supabase/types";
import { GOOGLE_SHOP_TARGETS, PAID_SHOP_TARGETS, shopCampaignLink } from "@/lib/shopCampaignLinks";
import {
  AFFILIATE_PERIODS,
  affiliateCustomRpcPeriod,
  formatAffiliateDate,
  getCustomDateRange,
  getYesterdayInIsrael,
  isIsoDate,
  normalizeAffiliatePeriod,
  type AffiliatePeriod,
  type CustomDateRange,
} from "@/lib/affiliatePeriods";

type Affiliate = Tables<"affiliates">;
type Coupon = Pick<Tables<"discount_codes">, "id" | "code" | "percent_off" | "active" | "affiliate_id" | "discount_scope">;
type Stat = { affiliate_id: string; visits: number; unique_visitors: number; add_to_carts: number; purchases: number; revenue: number; cancelled_orders: number; pending_orders: number; commission: number };
type CampaignStat = Stat & { campaign: string };
const SITE = "https://bemunashlema.co.il/shop";
const CHANNELS: Record<string, { label: string; source: string; medium: string }> = {
  influencer: { label: "משפיענית", source: "influencer", medium: "affiliate" },
  facebook: { label: "פייסבוק ואינסטגרם ממומן", source: "facebook", medium: "paid_social" },
  google: { label: "גוגל ממומן", source: "google", medium: "cpc" },
  other: { label: "אחר", source: "other", medium: "referral" },
};
const linkFor = (a: Affiliate) => {
  const c = CHANNELS[a.channel] ?? { source: "other", medium: "referral" };
  return `${SITE}?ref=${a.slug}&utm_source=${c.source}&utm_medium=${c.medium}&utm_campaign=${a.slug}`;
};
const catLink = (a: Affiliate, cat: string) => shopCampaignLink(linkFor(a), cat);
const ils = (n: number) => `₪${(Math.round(Number(n) * 100) / 100).toLocaleString("he-IL")}`;
const pct = (a: number, b: number) => (b > 0 ? `${((a / b) * 100).toFixed(1)}%` : "—");
const toSlug = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

type AdminAffiliatesProps = {
  period?: string;
  from?: string;
  to?: string;
  onPeriodChange?: (period: AffiliatePeriod, range?: CustomDateRange) => void;
  onDateRangeChange?: (range: CustomDateRange) => void;
};

const AdminAffiliates = ({ period: requestedPeriod = "all", from, to, onPeriodChange, onDateRangeChange }: AdminAffiliatesProps) => {
  const navigate = useNavigate();
  const period = normalizeAffiliatePeriod(requestedPeriod);
  const customRange = getCustomDateRange(from, to);
  const selectedPeriodLabel = period === "custom"
    ? customRange
      ? `${formatAffiliateDate(customRange.from)} — ${formatAffiliateDate(customRange.to)}`
      : "טווח תאריכים"
    : AFFILIATE_PERIODS.find((p) => p.value === period)?.label ?? "כל הזמן";
  const canLoadStats = period !== "custom" || customRange !== null;
  const rpcPeriod = period === "custom" && customRange ? affiliateCustomRpcPeriod(customRange) : period;
  const { user, loading: authBase } = useAuth();
  const { isAdmin, checking } = useIsAdmin(user?.id);
  const authLoading = authBase || checking;
  const [list, setList] = useState<Affiliate[]>([]);
  const [coupons, setCoupons] = useState<Record<string, Coupon>>({});
  const [couponDrafts, setCouponDrafts] = useState<Record<string, { code: string; percent: string }>>({});
  const [couponSaving, setCouponSaving] = useState<string | null>(null);
  const [stats, setStats] = useState<Record<string, Stat>>({});
  const [campaignStats, setCampaignStats] = useState<Record<string, CampaignStat>>({});
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(false);
  const loadRequest = useRef(0);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [channel, setChannel] = useState("influencer");
  const [commission, setCommission] = useState("0");
  const [saving, setSaving] = useState(false);
  const [resetTarget, setResetTarget] = useState<Affiliate | null>(null);
  const [resetting, setResetting] = useState(false);

  const load = async () => {
    const requestId = ++loadRequest.current;
    setStatsLoading(true);
    const [{ data: a }, { data: s, error }, { data: cs, error: campaignError }, { data: codes, error: codesError }] = await Promise.all([
      supabase.from("affiliates").select("*").order("created_at"),
      canLoadStats ? supabase.rpc("affiliate_stats", { _period: rpcPeriod }) : Promise.resolve({ data: [] as Stat[], error: null }),
      canLoadStats ? supabase.rpc("affiliate_campaign_stats", { _period: rpcPeriod }) : Promise.resolve({ data: [] as CampaignStat[], error: null }),
      supabase.from("discount_codes").select("id, code, percent_off, active, affiliate_id, discount_scope").not("affiliate_id", "is", null),
    ]);
    if (requestId !== loadRequest.current) return;
    if (error) toast({ title: "שגיאה בטעינת נתונים", description: error.message, variant: "destructive" });
    if (campaignError) toast({ title: "שגיאה בטעינת נתוני הקישורים", variant: "destructive" });
    if (codesError) toast({ title: "שגיאה בטעינת קופונים", variant: "destructive" });
    setCoupons(Object.fromEntries((codes ?? []).filter((c) => c.affiliate_id).map((c) => [c.affiliate_id!, c])));
    setList((a ?? []).filter((x) => x.channel !== "instagram"));
    setStats(Object.fromEntries(((s ?? []) as Stat[]).map((r) => [r.affiliate_id, r])));
    setCampaignStats(Object.fromEntries(((cs ?? []) as CampaignStat[]).map((r) => [`${r.affiliate_id}:${r.campaign}`, r])));
    setLoading(false);
    setStatsLoading(false);
  };
  useEffect(() => {
    if (!authLoading && user && isAdmin) void load();
    else if (!authLoading) {
      loadRequest.current += 1;
      setLoading(false);
      setStatsLoading(false);
    }
  }, [authLoading, user, isAdmin, period, from, to]);

  const changePeriod = (value: string) => {
    const nextPeriod = normalizeAffiliatePeriod(value);
    if (nextPeriod === "custom") {
      const yesterday = getYesterdayInIsrael();
      onPeriodChange?.(nextPeriod, customRange ?? { from: yesterday, to: yesterday });
    } else {
      onPeriodChange?.(nextPeriod);
    }
  };
  const changeCustomFrom = (value: string) => {
    if (!isIsoDate(value)) return;
    onDateRangeChange?.({ from: value, to: isIsoDate(to) && to >= value ? to : value });
  };
  const changeCustomTo = (value: string) => {
    if (!isIsoDate(value)) return;
    onDateRangeChange?.({ from: isIsoDate(from) && from <= value ? from : value, to: value });
  };

  const add = async () => {
    const s = toSlug(slug || name);
    if (!name.trim() || s.length < 2) return toast({ title: "יש למלא שם וקוד קישור באנגלית", variant: "destructive" });
    setSaving(true);
    const { error } = await supabase.from("affiliates").insert({ name: name.trim(), slug: s, channel, commission_percent: Number(commission) || 0 });
    setSaving(false);
    if (error) return toast({ title: error.code === "23505" ? "הקוד הזה כבר קיים" : "שמירה נכשלה", description: error.message, variant: "destructive" });
    setName(""); setSlug(""); setCommission("0");
    toast({ title: "נוסף בהצלחה" });
    void load();
  };
  const update = async (id: string, patch: Partial<Affiliate>) => {
    const { error } = await supabase.from("affiliates").update(patch).eq("id", id);
    if (error) return toast({ title: "עדכון נכשל", variant: "destructive" });
    void load();
  };
  const copy = (t: string) => { void navigator.clipboard.writeText(t); toast({ title: "הקישור הועתק" }); };
  const copyCoupon = async (code: string) => {
    try { await navigator.clipboard.writeText(code); toast({ title: "הקופון הועתק" }); }
    catch { toast({ title: "ההעתקה נכשלה — אפשר לסמן ולהעתיק את הקוד", variant: "destructive" }); }
  };
  const saveCoupon = async (a: Affiliate) => {
    const existing = coupons[a.id];
    const draft = couponDrafts[a.id];
    const code = (draft?.code ?? existing?.code ?? a.slug.toUpperCase()).trim().toUpperCase();
    const percentText = draft?.percent ?? (existing?.percent_off != null ? String(existing.percent_off) : "");
    const percent = Number(percentText);
    if (!/^[A-Z0-9-]{2,50}$/.test(code) || percentText.trim() === "" || !Number.isInteger(percent) || percent < 0 || percent > 100) {
      return toast({ title: "יש להזין קוד באנגלית ואחוז הנחה בין 0 ל־100", variant: "destructive" });
    }
    setCouponSaving(a.id);
    const values = { code, percent_off: percent, amount_off: null, min_order_amount: 0, first_order_only: false, affiliate_id: a.id };
    const { error } = existing
      ? await supabase.from("discount_codes").update(values).eq("id", existing.id).eq("affiliate_id", a.id)
      : await supabase.from("discount_codes").insert({ ...values, description: `קופון למשפיענית ${a.name}`, active: true });
    setCouponSaving(null);
    if (error) return toast({ title: error.code === "23505" ? "הקוד כבר קיים — בחרי קוד אחר" : "שמירת הקופון נכשלה", variant: "destructive" });
    setCouponDrafts((prev) => { const next = { ...prev }; delete next[a.id]; return next; });
    await load();
    toast({ title: "הקופון נשמר ומשויך למשפיענית" });
  };
  const resetStats = async () => {
    if (!resetTarget || resetting) return;
    setResetting(true);
    try {
      const { error } = await supabase.rpc("reset_affiliate_stats", { _affiliate_id: resetTarget.id });
      if (error) throw error;
      await load();
      setResetTarget(null);
      toast({ title: "הנתונים אופסו", description: "הספירה מתחילה מחדש. ההזמנות והקישור נשמרו." });
    } catch {
      toast({ title: "האיפוס נכשל", description: "הנתונים לא אופסו. נסי שוב.", variant: "destructive" });
    } finally {
      setResetting(false);
    }
  };

  if (authLoading || loading) return <div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="h-8 w-8 animate-spin text-gold" /></div>;
  if (!user) return <Navigate to="/admin/login" replace />;
  if (!isAdmin) return <div className="min-h-screen flex items-center justify-center bg-background" dir="rtl"><Card className="p-8">דף זה זמין למנהל בלבד.</Card></div>;

  return (
    <div className="min-h-screen bg-background py-6 px-4" dir="rtl">
      <div className="container max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-heading font-bold text-gradient-gold flex items-center gap-2"><Megaphone className="h-7 w-7 text-gold" />משפיעניות ושיווק שותפים</h1>
          <Button variant="outline" size="sm" onClick={() => navigate("/admin")}><ArrowRight className="h-4 w-4 ml-1" />לניהול</Button>
        </div>

        <Card className="p-4 border-gold/30 space-y-3" data-testid="affiliate-period-filter">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_16rem] sm:items-end">
            <div className="min-w-0">
              <h2 className="font-bold text-lg">סינון הנתונים לפי תקופה</h2>
              <p className="text-sm text-muted-foreground">הבחירה מעדכנת את כל הנתונים למטה, כולל הקישורים הנפרדים של טוהר.</p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="affiliate-period">תקופה להצגה</Label>
              <div className="flex items-center gap-2">
                <Select value={period} onValueChange={changePeriod}>
                  <SelectTrigger id="affiliate-period" aria-label="סינון תקופה" className="min-w-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {AFFILIATE_PERIODS.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                {statsLoading && <Loader2 className="h-5 w-5 shrink-0 animate-spin text-gold" aria-label="מעדכן נתונים" />}
              </div>
            </div>
          </div>
          {period === "custom" && (
            <div className="grid gap-3 sm:grid-cols-2" data-testid="affiliate-custom-dates">
              <div className="space-y-1">
                <Label htmlFor="affiliate-from">מתאריך</Label>
                <Input id="affiliate-from" aria-label="מתאריך" type="date" dir="ltr" value={from ?? ""} onChange={(event) => changeCustomFrom(event.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="affiliate-to">עד תאריך</Label>
                <Input id="affiliate-to" aria-label="עד תאריך" type="date" dir="ltr" value={to ?? ""} onChange={(event) => changeCustomTo(event.target.value)} />
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground" data-testid="affiliate-period-summary">
            {period === "custom" && !customRange ? "בחרי תאריך התחלה וסיום כדי להציג את הנתונים." : <>מציג: <b>{selectedPeriodLabel}</b>. הימים מחושבים לפי שעון ישראל; גם אחרי איפוס ידני לא מוצגים נתונים מלפניו.</>}
          </p>
        </Card>

        <Card className="p-5 border-gold/30 space-y-4">
          <h2 className="font-bold text-lg">הוספת משפיענית / ערוץ</h2>
          <div className="grid gap-3 sm:grid-cols-4">
            <div><Label>שם</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="נועה כהן" /></div>
            <div><Label>קוד קישור (אנגלית)</Label><Input dir="ltr" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="noa" /></div>
            <div><Label>ערוץ</Label>
              <select className="w-full h-10 rounded-md border border-input bg-background px-3" value={channel} onChange={(e) => setChannel(e.target.value)}>
                {Object.entries(CHANNELS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select></div>
            <div><Label>עמלה %</Label><Input type="number" min={0} max={100} value={commission} onChange={(e) => setCommission(e.target.value)} /></div>
          </div>
          <Button onClick={add} disabled={saving} className="gap-2"><Plus className="h-4 w-4" />הוספה ויצירת קישור</Button>
          <p className="text-xs text-muted-foreground">"כניסות" סופר כל פתיחה של הקישור, "מבקרות" סופר מבקרות שונות, ו"הוספות לסל" סופר כל הוספה מוצלחת של מוצר לסל. רכישה נספרת רק אחרי שסימנת את ההזמנה כ"שולם", ולא נספרת אם בוטלה או הוחזרה. הלקוחה נשמרת למשפיענית 30 יום, אם אישרה עוגיות מדידה. מזהה קליק של פייסבוק או אינסטגרם לבדו נחשב מקור לא מסווג, לא ממומן. רק הקישור הייעודי למודעות נספר בנפרד; גם פתיחה שלו לצורך בדיקה נספרת. מזהי קליק של גוגל ממשיכים להיות משויכים לגוגל ממומן.</p>
        </Card>

        <div className="grid gap-4">
          {list.map((a) => {
            const s = stats[a.id];
            const v = Number(s?.visits ?? 0), cart = Number(s?.add_to_carts ?? 0), buy = Number(s?.purchases ?? 0);
            const link = linkFor(a);
            const coupon = coupons[a.id];
            const draft = couponDrafts[a.id] ?? { code: coupon?.code ?? a.slug.toUpperCase(), percent: coupon?.percent_off != null ? String(coupon.percent_off) : "" };
            return (
              <Card key={a.id} className="p-5 border-gold/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><p className="font-bold text-lg">{a.name}</p><p className="text-xs text-muted-foreground">{a.slug === "facebook-ads" ? "כניסות כלליות והיסטוריה — לא הוכחה למודעה" : CHANNELS[a.channel]?.label ?? a.channel}</p></div>
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <Button variant="outline" size="sm" className="gap-2" aria-label={`איפוס נתונים — ${a.name}`} onClick={() => setResetTarget(a)} disabled={resetting}><RotateCcw className="h-4 w-4" />איפוס נתונים</Button>
                    <div className="flex items-center gap-2">פעיל <Switch checked={a.active} onCheckedChange={(c) => update(a.id, { active: c })} /></div>
                  </div>
                </div>
                {a.slug === "facebook-ads" ? (
                  <p className="text-sm text-muted-foreground">הנתונים הישנים נשמרו כאן, כי אי אפשר לדעת בדיעבד אילו כניסות היו ממודעות ואילו משיתופים. לפרסום ממומן השתמשי בקישור שבכרטיס ״פייסבוק ואינסטגרם — קישור לממומן״.</p>
                ) : (
                  <div className="flex gap-2"><Input dir="ltr" readOnly value={link} aria-label={`קישור — ${a.name}`} className="text-xs" /><Button size="sm" variant="outline" aria-label={`העתקת קישור — ${a.name}`} onClick={() => copy(link)}><Copy className="h-4 w-4" /></Button></div>
                )}
                {a.channel === "influencer" && (
                  <div className="rounded-md border border-gold/20 p-3 space-y-2">
                    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_7rem_auto_auto] items-end">
                      <div className="min-w-0"><Label htmlFor={`coupon-${a.id}`}>קוד קופון — {a.name}</Label><Input id={`coupon-${a.id}`} dir="ltr" value={draft.code} onChange={(e) => setCouponDrafts((prev) => ({ ...prev, [a.id]: { ...draft, code: e.target.value.toUpperCase() } }))} /></div>
                      <div><Label htmlFor={`percent-${a.id}`}>הנחה %</Label><Input id={`percent-${a.id}`} type="number" min={0} max={100} value={draft.percent} onChange={(e) => setCouponDrafts((prev) => ({ ...prev, [a.id]: { ...draft, percent: e.target.value } }))} /></div>
                      <Button variant="outline" disabled={couponSaving !== null} onClick={() => void saveCoupon(a)}>{couponSaving === a.id ? "שומרת…" : coupon ? "שמירת קופון" : "יצירת קופון"}</Button>
                      <Button variant="outline" disabled={!coupon?.active} aria-label={`העתקת קופון — ${a.name}`} onClick={() => { if (coupon) void copyCoupon(coupon.code); }} className="gap-2"><Copy className="h-4 w-4" />העתקת קופון</Button>
                    </div>
                    <p className="text-xs text-muted-foreground">{coupon ? `קופון ${coupon.active ? "פעיל" : "לא פעיל"}: ${coupon.code}` : "הקופון יופעל רק לאחר שמירה."} רכישה עם הקוד משויכת למשפיענית גם בלי הלינק, ונספרת פעם אחת לאחר תשלום. {coupon?.discount_scope === "launch_and_volume" ? "הנחה על כל הנפחים והנחה נוספת על מטפחות הערב לאחר הנחת 20%." : coupon?.discount_scope === "launch_only" ? "הנחה נוספת רק על מטפחות הערב לאחר הנחת 20%." : "אין כפל עם מבצע ההשקה; גם כשאין הנחה נוספת, השיוך נשמר."}</p>
                  </div>
                )}
                {a.slug === "tohar" && (
                  <section className="rounded-lg border border-gold/30 bg-muted/20 p-4 space-y-4" aria-labelledby={`tohar-links-${a.id}`}>
                    <div>
                      <h3 id={`tohar-links-${a.id}`} className="font-bold">הקישורים הייעודיים של טוהר</h3>
                      <p className="text-xs text-muted-foreground">כל קישור פותח את הקטגוריה המתאימה ומציג נתונים נפרדים. הסיכום הכללי למטה כולל גם רכישות עם הקופון בלי קישור.</p>
                    </div>
                    {GOOGLE_SHOP_TARGETS.filter((c) => c.key === "scarves" || c.key === "volume").map((c) => {
                      const label = c.key === "scarves" ? "מטפחות" : "נפחים";
                      const campaignLink = catLink(a, c.key);
                      const campaignStat = campaignStats[`${a.id}:${c.key}`];
                      return (
                        <div key={c.key} data-testid={`tohar-campaign-${c.key}`} className="rounded-md border border-gold/20 bg-background p-3 space-y-3">
                          <p className="font-bold text-sm">קישור ל{label}</p>
                          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                            <Input aria-label={`קישור ${label} — ${a.name}`} dir="ltr" readOnly value={campaignLink} className="min-w-0 text-xs" />
                            <Button size="sm" variant="outline" className="gap-2" aria-label={`העתקת קישור ${label} — ${a.name}`} onClick={() => copy(campaignLink)}><Copy className="h-4 w-4" />העתקה</Button>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-center text-sm">
                            {[
                              ["כניסות", campaignStat?.visits ?? 0],
                              ["מבקרות", campaignStat?.unique_visitors ?? 0],
                              ["הוספות לסל", campaignStat?.add_to_carts ?? 0],
                              ["רכישות ששולמו", campaignStat?.purchases ?? 0],
                              ["הכנסות", ils(campaignStat?.revenue ?? 0)],
                              ["עמלה לתשלום", ils(campaignStat?.commission ?? 0)],
                            ].map(([statLabel, value]) => <div key={String(statLabel)} className="rounded-md bg-muted/40 p-2"><p className="text-xs text-muted-foreground">{statLabel}</p><p className="font-bold">{value}</p></div>)}
                          </div>
                        </div>
                      );
                    })}
                    <p className="text-xs text-muted-foreground">ההפרדה נספרת מפתיחות חדשות של הקישורים. רכישה עם TOHAR נשמרת לקישור שדרכו הגיעה הלקוחה; קופון בלי קישור נספר רק בסיכום הכללי.</p>
                  </section>
                )}
                {(a.channel === "google" || (a.channel === "facebook" && a.slug !== "facebook-ads")) && (
                  <div className="space-y-2">
                    <p className="text-sm font-bold">קישורים לקידום ממומן לפי קטגוריה:</p>
                    {PAID_SHOP_TARGETS.map((c) => { const l = catLink(a, c.key); return (
                      <div key={c.key} className="grid gap-2 sm:grid-cols-[10rem_minmax(0,1fr)_auto] items-center"><span className="text-sm">{c.label}</span><Input dir="ltr" readOnly value={l} aria-label={`קישור ${c.label} — ${a.name}`} className="min-w-0 text-xs" /><Button size="sm" variant="outline" aria-label={`העתקת קישור ${c.label} — ${a.name}`} onClick={() => copy(l)}><Copy className="h-4 w-4" /></Button></div>
                    ); })}
                  </div>
                )}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-center text-sm">
                  {[
                    ["כניסות", v], ["מבקרות", s?.unique_visitors ?? 0], ["הוספות לסל", cart], ["רכישות", buy],
                    ["הכנסות", ils(s?.revenue ?? 0)], ["המרה", pct(buy, v)], ["ממתינות", s?.pending_orders ?? 0], ["בוטלו/הוחזרו", s?.cancelled_orders ?? 0],
                  ].map(([l, val]) => <div key={String(l)} className="rounded-md bg-muted/40 p-2"><p className="text-xs text-muted-foreground">{l}</p><p className="font-bold">{val}</p></div>)}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span>עמלה %</span>
                  <Input type="number" min={0} max={100} className="w-24" defaultValue={String(a.commission_percent)} onBlur={(e) => { const n = Number(e.target.value); if (n !== Number(a.commission_percent)) void update(a.id, { commission_percent: n }); }} />
                  <span>עמלה לתשלום (ללא משלוח): <b>{ils(s?.commission ?? 0)}</b></span>
                  <span className="text-muted-foreground">הוספה לסל: {pct(cart, v)}</span>
                </div>
                {a.slug === "tohar" && <p className="text-xs text-muted-foreground">העמלה מחושבת אוטומטית לפי האחוז המוגדר, מסכום ההזמנות לאחר הנחות וללא משלוח. רק הזמנות ששולמו ולא בוטלו או הוחזרו נכללות, מאז איפוס הנתונים האחרון.</p>}
                {a.stats_reset_at && <p className="text-xs text-muted-foreground">הנתונים נספרים מאז האיפוס: {new Date(a.stats_reset_at).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" })}</p>}
              </Card>
            );
          })}
        </div>
      </div>
      <AlertDialog open={resetTarget !== null} onOpenChange={(open) => { if (!open && !resetting) setResetTarget(null); }}>
        <AlertDialogContent dir="rtl" className="w-[calc(100%-2rem)] max-h-[90dvh] overflow-y-auto data-[state=open]:animate-none data-[state=closed]:animate-none">
          <AlertDialogHeader className="text-right sm:text-right">
            <AlertDialogTitle>לאפס את הנתונים של {resetTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>כל המונים של הלינק הזה, כולל כניסות, מבקרות, הוספות לסל, רכישות, הכנסות ועמלות, יתחילו מחדש מאפס. ההזמנות והקישור לא יימחקו, ולינקים אחרים לא ישתנו. גם הזמנה ישנה שתשולם בהמשך לא תיכלל בספירה החדשה.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={resetting}>ביטול</AlertDialogCancel>
            <AlertDialogAction disabled={resetting} onClick={(event) => { event.preventDefault(); void resetStats(); }}>{resetting ? "מאפסת…" : "אישור איפוס"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
export default AdminAffiliates;
