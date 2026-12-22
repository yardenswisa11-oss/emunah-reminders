import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { requestCheckoutClubCode } from "@/lib/clubRegistration";
import { verifyClubOtp } from "@/lib/clubOtp";

interface Props {
  email: string;
  onEmailChange: (email: string) => void;
  onVerified: () => void;
  checking: boolean;
  checked: boolean;
  error: string;
}

export default function CheckoutClubAccess({ email, onEmailChange, onVerified, checking, checked, error }: Props) {
  const [pendingEmail, setPendingEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState("");
  const [resendSeconds, setResendSeconds] = useState(0);
  const normalized = email.trim().toLowerCase();
  useEffect(() => { setPendingEmail(""); setCode(""); setLocalError(""); setResendSeconds(0); }, [normalized]);
  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setTimeout(() => setResendSeconds((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendSeconds]);
  async function send() {
    setBusy(true); setLocalError("");
    try { setPendingEmail(await requestCheckoutClubCode(email)); setCode(""); setResendSeconds(60); }
    catch (e) { setLocalError(e instanceof Error ? e.message : "שליחת הקוד נכשלה"); }
    finally { setBusy(false); }
  }
  async function verify() {
    setBusy(true); setLocalError("");
    try { await verifyClubOtp(pendingEmail, code); onVerified(); }
    catch { setLocalError("הקוד שגוי או שפג תוקפו. בדקי את הקוד או בקשי קוד חדש."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-3">
    <Label htmlFor="checkout-member-email">המייל שאיתו הצטרפת למועדון</Label>
    <Input id="checkout-member-email" type="email" autoComplete="email" dir="ltr" maxLength={255} value={email}
      onChange={(event) => onEmailChange(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} />
    {!pendingEmail ? <Button type="button" disabled={busy || !normalized} onClick={send}>שלחי קוד לקבלת הנחת מועדון</Button> : <>
      <p className="text-sm text-muted-foreground">שלחנו קוד למייל שלך. הזיני אותו כאן — אין צורך ללחוץ על קישור.</p>
      <Label htmlFor="checkout-club-code">קוד האימות להנחת מועדון</Label>
      <Input id="checkout-club-code" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={code}
        onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void verify(); } }} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={busy || code.length < 6} onClick={verify}>אימות וקבלת ההנחה</Button>
        <Button type="button" variant="ghost" disabled={busy || resendSeconds > 0} onClick={send}>{resendSeconds > 0 ? `שליחה חוזרת בעוד ${resendSeconds} שניות` : "שלחי קוד חדש"}</Button>
      </div>
    </>}
    <p role="status" className="text-xs text-muted-foreground">
      {(busy || checking) && <Loader2 className="inline h-3.5 w-3.5 animate-spin" />}
      {checking ? "בודקת זכאות להנחה…" : checked ? "לא נמצאה זכאות להנחת קנייה ראשונה במייל הזה." : "הנחת המועדון תינתן לאחר אימות בקוד. אפשר להזמין גם בלי ההנחה ובלי אימות."}
    </p>
    {(localError || error) && <p role="alert" className="text-sm text-destructive">{localError || error}</p>}
  </div>;
}