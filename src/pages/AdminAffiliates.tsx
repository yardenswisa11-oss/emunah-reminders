import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "@/lib/router-compat";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ArrowRight, Copy, Loader2, Megaphone, Plus, RotateCcw } from "lucide-react";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import type { Tables } from "@/integrations/supabase/types";
import { GOOGLE_SHOP_TARGETS, shopCampaignLink } from "@/lib/shopCampaignLinks";

type Affiliate = Tables<"affiliates">;
type Stat = { affiliate_id: string; visits: number; unique_visitors: number; add_to_carts: number; purchases: number; revenue: number; cancelled_orders: number; pending_orders: number; commission: number };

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

const AdminAffiliates = () => {
  const navigate = useNavigate();
  const { user, loading: authBase } = useAuth();
  const { isAdmin, checking } = useIsAdmin(user?.id);
  const authLoading = authBase || checking;
  const [list, setList] = useState<Affiliate[]>([]);
  const [stats, setStats] = useState<Record<string, Stat>>({});
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [channel, setChannel] = useState("influencer");
  const [commission, setCommission] = useState("0");
  const [saving, setSaving] = useState(false);
  const [resetTarget, setResetTarget] = useState<Affiliate | null>(null);
  const [resetting, setResetting] = useState(false);

  const load = async () => {
    const [{ data: a }, { data: s, error }] = await Promise.all([
      supabase.from("affiliates").select("*").order("created_at"),
      supabase.rpc("affiliate_stats"),
    ]);
    if (error) toast({ title: "שגיאה בטעינת נתונים", description: error.message, variant: "destructive" });
    setList((a ?? []).filter((x) => x.channel !== "instagram"));
    setStats(Object.fromEntries(((s ?? []) as Stat[]).map((r) => [r.affiliate_id, r])));
    setLoading(false);
  };
  useEffect(() => { if (!authLoading && user && isAdmin) void load(); else if (!authLoading) setLoading(false); }, [authLoading, user, isAdmin]);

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
          <p className="text-xs text-muted-foreground">"כניסות" סופר כל פתיחה של הקישור, "מבקרות" סופר מבקרות שונות, ו"הוספות לסל" סופר כל הוספה מוצלחת של מוצר לסל. רכישה נספרת רק אחרי שסימנת את ההזמנה כ"שולם", ולא נספרת אם בוטלה או הוחזרה. הלקוחה נשמרת למשפיענית 30 יום, אם אישרה עוגיות מדידה. גם מודעות גוגל ופייסבוק עם מזהה קליק אוטומטי משויכות לערוץ הממומן.</p>
        </Card>

        <div className="grid gap-4">
          {list.map((a) => {
            const s = stats[a.id];
            const v = Number(s?.visits ?? 0), cart = Number(s?.add_to_carts ?? 0), buy = Number(s?.purchases ?? 0);
            const link = linkFor(a);
            return (
              <Card key={a.id} className="p-5 border-gold/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><p className="font-bold text-lg">{a.name}</p><p className="text-xs text-muted-foreground">{CHANNELS[a.channel]?.label ?? a.channel}</p></div>
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <Button variant="outline" size="sm" className="gap-2" aria-label={`איפוס נתונים — ${a.name}`} onClick={() => setResetTarget(a)} disabled={resetting}><RotateCcw className="h-4 w-4" />איפוס נתונים</Button>
                    <div className="flex items-center gap-2">פעיל <Switch checked={a.active} onCheckedChange={(c) => update(a.id, { active: c })} /></div>
                  </div>
                </div>
                <div className="flex gap-2"><Input dir="ltr" readOnly value={link} className="text-xs" /><Button size="sm" variant="outline" onClick={() => copy(link)}><Copy className="h-4 w-4" /></Button></div>
                {a.channel === "google" && (
                  <div className="space-y-2">
                    <p className="text-sm font-bold">קישורים לפי קטגוריה:</p>
                    {GOOGLE_SHOP_TARGETS.map((c) => { const l = catLink(a, c.key); return (
                      <div key={c.key} className="flex items-center gap-2"><span className="w-40 text-sm shrink-0">{c.label}</span><Input dir="ltr" readOnly value={l} className="text-xs" /><Button size="sm" variant="outline" onClick={() => copy(l)}><Copy className="h-4 w-4" /></Button></div>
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
