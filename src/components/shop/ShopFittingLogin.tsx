import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Mail, Loader2, Crown } from "lucide-react";
import { Link, useNavigate } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { checkFittingClubAccess } from "@/lib/virtualTryOn.functions";
import { requestFittingClubCode } from "@/lib/clubRegistration";
import { verifyClubOtp } from "@/lib/clubOtp";
import { fittingEmailSchema, useFittingAccessStore } from "@/lib/fittingAccessStore";
import ShopHeader from "./ShopHeader";
import PromoPopup from "./PromoPopup";

export default function ShopFittingLogin() {
  const check = useServerFn(checkFittingClubAccess);
  const navigate = useNavigate();
  const savedEmail = useFittingAccessStore((state) => state.email);
  const hydrate = useFittingAccessStore((state) => state.hydrate);
  const enter = useFittingAccessStore((state) => state.enter);
  const [email, setEmail] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [code, setCode] = useState("");
  const [resendSeconds, setResendSeconds] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [needsRegistration, setNeedsRegistration] = useState(false);

  useEffect(() => { hydrate(); }, [hydrate]);
  useEffect(() => { if (savedEmail) setEmail(savedEmail); }, [savedEmail]);
  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setTimeout(() => setResendSeconds((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendSeconds]);

  async function sendCode(normalizedEmail: string) {
    const sentTo = await requestFittingClubCode(normalizedEmail);
    setPendingEmail(sentTo);
    setCode("");
    setResendSeconds(60);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setNeedsRegistration(false);
    try {
      if (pendingEmail) {
        try { await verifyClubOtp(pendingEmail, code); }
        catch { throw new Error("הקוד שגוי או שפג תוקפו. בדקי את הקוד או בקשי קוד חדש."); }
        enter(pendingEmail);
        navigate("/shop?tryon=1", { replace: true });
        return;
      }
      const parsed = fittingEmailSchema.safeParse(email);
      if (!parsed.success) throw new Error("נא להזין כתובת מייל תקינה");
      const result = await check({ data: { email: parsed.data } });
      if (!result.eligible) {
        setNeedsRegistration(true);
        throw new Error("המדידה מיועדת לחברות מועדון. אפשר להצטרף בחינם או לנסות מייל אחר.");
      }
      await sendCode(parsed.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "לא ניתן להיכנס למדידה כרגע. נסי שוב.");
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    if (!pendingEmail || resendSeconds > 0) return;
    setLoading(true);
    setError("");
    try { await sendCode(pendingEmail); }
    catch (err) { setError(err instanceof Error ? err.message : "שליחת הקוד נכשלה. נסי שוב."); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen bg-background">
      <ShopHeader />
      <PromoPopup />
      <main dir="rtl" className="mx-auto max-w-md px-5 py-12 text-center">
        <Crown className="mx-auto mb-5 h-10 w-10 text-gold" />
        <h1 className="font-shop text-3xl text-gold mb-3">כניסה למדידה</h1>
        <p className="text-muted-foreground mb-7">חברת מועדון? הזיני את המייל שאיתו נרשמת ונשלח לך קוד אימות.</p>
        <form onSubmit={submit} className="space-y-4 text-right">
          <Label htmlFor="fitting-email">המייל שלך</Label>
          <Input id="fitting-email" type="email" dir="ltr" autoComplete="email" required disabled={!!pendingEmail} maxLength={255}
            value={email} onChange={(event) => { setEmail(event.target.value); setError(""); setNeedsRegistration(false); }} />
          {pendingEmail && <>
            <p className="text-sm text-muted-foreground">שלחנו קוד למייל שלך. הזיני אותו כאן — אין צורך ללחוץ על קישור.</p>
            <Label htmlFor="fitting-code">קוד האימות למדידה</Label>
            <Input id="fitting-code" dir="ltr" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,8}" minLength={6} maxLength={8} required
              value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} className="text-center" />
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="ghost" disabled={loading || resendSeconds > 0} onClick={resend}>
                {resendSeconds > 0 ? `שליחה חוזרת בעוד ${resendSeconds} שניות` : "שלחי קוד חדש"}
              </Button>
              <Button type="button" variant="link" disabled={loading} onClick={() => { setPendingEmail(""); setCode(""); setError(""); }}>החלפת מייל</Button>
            </div>
          </>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={loading || (!!pendingEmail && code.length < 6)} className="w-full h-12 font-bold">
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <><Mail className="h-4 w-4" /> {pendingEmail ? "אימות וכניסה למדידה" : "שלחי קוד אימות"}</>}
          </Button>
        </form>
        <p className="mt-7 mb-3 text-sm text-muted-foreground">עדיין לא חברת מועדון?</p>
        <Button asChild variant={needsRegistration ? "default" : "outline"} className="w-full h-12">
          <Link to="/club?fitting=1">הרשמה למועדון בחינם</Link>
        </Button>
        <Button asChild variant="link" className="mt-5"><Link to="/shop">חזרה לחנות</Link></Button>
      </main>
    </div>
  );
}
