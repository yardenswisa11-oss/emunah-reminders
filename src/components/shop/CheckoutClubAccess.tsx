import { useState } from "react";
import { Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { clubEmailSchema } from "@/lib/clubRegistration";
import { clubOtpSchema, verifyClubOtp } from "@/lib/clubOtp";

interface Props {
  email: string;
  onEmailChange: (email: string) => void;
}

export default function CheckoutClubAccess({ email, onEmailChange }: Props) {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [codeEmail, setCodeEmail] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);

  async function sendAccessCode() {
    const parsed = clubEmailSchema.safeParse(email);
    if (!parsed.success) {
      setError("נא להזין כתובת מייל תקינה.");
      return;
    }
    setSending(true);
    setError("");
    try {
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: parsed.data,
        options: {
          // Email-only club members may not have an auth account yet.
          // The existing verified-session membership check decides eligibility.
          shouldCreateUser: true,
          emailRedirectTo: `${window.location.origin}/checkout`,
        },
      });
      if (authError) throw authError;
      onEmailChange(parsed.data);
      setCodeEmail(parsed.data);
      setCode("");
      setSent(true);
    } catch {
      setError("לא ניתן לשלוח קוד כרגע. נסי שוב בעוד כמה דקות.");
    } finally {
      setSending(false);
    }
  }

  async function verifyCode() {
    if (!clubOtpSchema.safeParse(code).success) {
      setError("נא להזין את הקוד המלא שקיבלת במייל.");
      return;
    }
    setVerifying(true);
    setError("");
    try {
      await verifyClubOtp(codeEmail, code);
      setCode("");
      setVerified(true);
    } catch {
      setError("הקוד שגוי או שפג תוקפו. בדקי את הקוד או בקשי קוד חדש.");
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="space-y-3">
      <Label htmlFor="checkout-member-email">המייל שאיתו הצטרפת למועדון</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="checkout-member-email"
          type="email"
          autoComplete="email"
          dir="ltr"
          maxLength={255}
          value={email}
          disabled={sending || verifying || verified}
          onChange={(event) => {
            onEmailChange(event.target.value);
            setSent(false);
            setCode("");
            setCodeEmail("");
            setError("");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              if (!sending && !sent) void sendAccessCode();
            }
          }}
          className="min-w-0 flex-1"
        />
        <Button type="button" variant="outline" disabled={sending || verifying || verified || !email.trim()} onClick={sendAccessCode} className="gap-2 border-gold/50 text-gold">
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
          {sent ? "שלחי קוד חדש" : "שלחי לי קוד"}
        </Button>
      </div>
      {sent && !verified && (
        <div className="space-y-2">
          <Label htmlFor="checkout-member-code">קוד האימות מהמייל</Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input id="checkout-member-code" autoComplete="one-time-code" inputMode="numeric" dir="ltr" maxLength={8} value={code} disabled={sending || verifying} onChange={(event) => { setCode(event.target.value.replace(/\D/g, "")); setError(""); }} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); if (!verifying && !sending) void verifyCode(); } }} className="min-w-0 flex-1" />
            <Button type="button" disabled={sending || verifying || !code.trim()} onClick={verifyCode} className="gap-2 bg-gradient-gold text-primary-foreground">
              {verifying && <Loader2 className="h-4 w-4 animate-spin" />}
              אישור הקוד
            </Button>
          </div>
        </div>
      )}
      <p className="text-xs text-muted-foreground" role={sent ? "status" : undefined}>
        {verified
          ? "המייל אומת. ההנחה ניתנת לחברות מועדון פעילות בלבד — ללא כפל הנחות."
          : sent
            ? "הזיני כאן את הקוד שקיבלת במייל — אין צורך לצאת מהקופה."
            : "לאחר אימות בקוד, ההנחה תופיע אוטומטית לחברות מועדון — ללא קופון וללא כפל הנחות."}
      </p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}