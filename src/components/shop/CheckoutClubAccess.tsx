import { useState } from "react";
import { Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { clubEmailSchema } from "@/lib/clubRegistration";

interface Props {
  email: string;
  onEmailChange: (email: string) => void;
}

export default function CheckoutClubAccess({ email, onEmailChange }: Props) {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function sendAccessLink() {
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
      setSent(true);
    } catch {
      setError("לא ניתן לשלוח קישור כניסה כרגע. נסי שוב בעוד כמה דקות.");
    } finally {
      setSending(false);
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
          onChange={(event) => {
            onEmailChange(event.target.value);
            setSent(false);
            setError("");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              if (!sending && !sent) void sendAccessLink();
            }
          }}
          className="min-w-0 flex-1"
        />
        <Button type="button" variant="outline" disabled={sending || sent || !email.trim()} onClick={sendAccessLink} className="gap-2 border-gold/50 text-gold">
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
          {sent ? "הבקשה נשלחה" : "שלחי לי קישור כניסה"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground" role={sent ? "status" : undefined}>
        {sent
          ? "בדקי את המייל ולחצי על קישור הכניסה כדי לחזור לקופה. ההנחה תופיע לאחר זיהוי חברות המועדון."
          : "לאחר אישור המייל, ההנחה תופיע אוטומטית לחברות מועדון — ללא קופון וללא כפל הנחות."}
      </p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}