import { useState } from "react";
import { Crown, Mail, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useClubSignup } from "./useClubSignup";
import ClubOtpFields from "./ClubOtpFields";
import ClubMailingConsent from "./ClubMailingConsent";
import { toast } from "sonner";
import ClubSignupResult from "./ClubSignupResult";
import { useFittingAccessStore } from "@/lib/fittingAccessStore";
import { Link } from "@/lib/router-compat";
import { useSearch } from "@tanstack/react-router";

export default function ClubEmailRegistration() {
  const signup = useClubSignup();
  const search = useSearch({ strict: false });
  const forFitting = "fitting" in search && (search.fitting === "1" || search.fitting === 1);
  const enterFitting = useFittingAccessStore((state) => state.enter);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [alreadyMember, setAlreadyMember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mailingConsent, setMailingConsent] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await signup.submit(email, mailingConsent);
      if (!result) return;
      setAlreadyMember(result === "already-member");
      if (result === "already-member") toast.success("את כבר חברת מועדון 💛");
      setSent(true);
      if (forFitting) enterFitting(email);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ההרשמה נכשלה, נסי שוב.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main dir="rtl" className="mx-auto max-w-md px-5 py-16 text-center">
      <Crown className="mx-auto mb-5 h-10 w-10 text-gold" />
      <h1 className="font-shop text-3xl text-gold mb-3">מועדון באמונה שלמה</h1>
      {sent ? (
        <div className="space-y-4">
          <Mail className="mx-auto h-8 w-8 text-gold" />
          {forFitting ? <p role="status" className="font-bold text-gold">{alreadyMember ? "את כבר חברת מועדון 💛" : "ברוכה הבאה למשפחת באמונה שלמה 💛"}</p> : <ClubSignupResult alreadyMember={alreadyMember} />}
          {forFitting && <Button asChild className="w-full"><Link to="/shop?tryon=1">המשיכי למדידה</Link></Button>}
        </div>
      ) : (
        <>
          <p className="text-muted-foreground mb-7">הצטרפי במייל וקבלי 10% הנחה לקנייה הראשונה — ללא כפל הנחות.</p>
          <form onSubmit={submit} className="space-y-4 text-right">
            <Label htmlFor="club-email">המייל שלך</Label>
            <Input id="club-email" type="email" autoComplete="email" dir="ltr" required disabled={!!signup.pendingEmail} maxLength={255} value={email} onChange={(event) => setEmail(event.target.value)} />
            <ClubMailingConsent id="club-mailing" checked={mailingConsent} onChange={setMailingConsent} />
            {signup.pendingEmail && <ClubOtpFields signup={signup} id="club-code" />}
            <Button type="submit" disabled={loading || !mailingConsent} className="w-full h-12 bg-gradient-gold text-primary-foreground font-bold">
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : signup.pendingEmail ? "אימות והצטרפות למועדון" : "שלחי קוד אימות"}
            </Button>
          </form>
        </>
      )}
      {error && <p role="alert" className="mt-4 text-destructive">{error}</p>}
    </main>
  );
}
