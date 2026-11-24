import { useState } from "react";
import { Crown, Mail, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestClubAccess } from "@/lib/clubRegistration";
import ClubMailingConsent from "./ClubMailingConsent";
import { toast } from "sonner";

export default function ClubEmailRegistration() {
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
      const result = await requestClubAccess(email, mailingConsent);
      setAlreadyMember(result === "already-member");
      if (result === "already-member") toast.success("את כבר חברת מועדון 💛");
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "השליחה נכשלה, נסי שוב.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main dir="rtl" className="mx-auto max-w-md px-5 py-16 text-center">
      <Crown className="mx-auto mb-5 h-10 w-10 text-gold" />
      <h1 className="font-shop text-3xl text-gold mb-3">מועדון באמונה שלמה</h1>
      {sent ? (
        <div className="space-y-4" role="status">
          <Mail className="mx-auto h-8 w-8 text-gold" />
          <h2 className="text-xl font-bold text-foreground">{alreadyMember ? "את כבר חברת מועדון 💛" : "קישור אישור נשלח למייל שלך"}</h2>
          <p className="text-muted-foreground">{alreadyMember ? "אין צורך להירשם שוב — ההטבות שלך כבר זמינות במועדון." : "לחצי על הקישור במייל להשלמת ההצטרפות או לכניסה לחשבון קיים. כדאי לבדוק גם בספאם ובקידומי מכירות."}</p>
          <Button variant="outline" onClick={() => setSent(false)}>שליחה מחדש או שינוי מייל</Button>
        </div>
      ) : (
        <>
          <p className="text-muted-foreground mb-7">הצטרפות וכניסה במייל בלבד — ללא סיסמה.</p>
          <form onSubmit={submit} className="space-y-4 text-right">
            <Label htmlFor="club-email">המייל שלך</Label>
            <Input id="club-email" type="email" autoComplete="email" dir="ltr" required maxLength={255} value={email} onChange={(event) => setEmail(event.target.value)} />
            <ClubMailingConsent id="club-mailing" checked={mailingConsent} onChange={setMailingConsent} />
            <Button type="submit" disabled={loading || !mailingConsent} className="w-full h-12 bg-gradient-gold text-primary-foreground font-bold">
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "הצטרפי / היכנסי למועדון"}
            </Button>
            <p className="text-sm text-muted-foreground text-center">נשלח לך קישור אישור למייל.</p>
          </form>
        </>
      )}
      {error && <p role="alert" className="mt-4 text-destructive">{error}</p>}
    </main>
  );
}