import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { useClubSignup } from "./useClubSignup";

export default function ClubOtpFields({ signup, id }: { signup: ReturnType<typeof useClubSignup>; id: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const remaining = Math.max(0, Math.ceil((signup.resendAt - now) / 1000));
  return <div className="space-y-3">
    <p className="text-sm text-muted-foreground">שלחנו קוד אימות למייל <span dir="ltr" className="break-all">{signup.pendingEmail}</span></p>
    <label htmlFor={id} className="text-sm">קוד האימות</label>
    <Input id={id} aria-label="קוד האימות" dir="ltr" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,8}" minLength={6} maxLength={8} required value={signup.code} onChange={e => signup.setCode(e.target.value.replace(/\D/g, ""))} className="text-center" />
    <Button type="button" variant="ghost" disabled={signup.resending || remaining > 0} onClick={signup.resend} className="w-full">{remaining ? `שליחה חוזרת בעוד ${remaining} שניות` : "שלחי קוד חדש"}</Button>
    {signup.resendError && <p role="alert" className="text-sm text-destructive">{signup.resendError}</p>}
  </div>;
}