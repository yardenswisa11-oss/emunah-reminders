import { useState } from "react";
import { Crown, Mail, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestClubAccess, requestClubLogin } from "@/lib/clubRegistration";
import ClubMailingConsent from "./ClubMailingConsent";
import { toast } from "sonner";
import ClubSignupResult from "./ClubSignupResult";

export default function ClubEmailRegistration() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [alreadyMember, setAlreadyMember] = useState(false);
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mailingConsent, setMailingConsent] = useState(false);
  const [mode, setMode] = useState<"join" | "login">("join");
  const [loginSent, setLoginSent] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (mode === "login") {
        await requestClubLogin(email);
        setLoginSent(true);
        setSent(true);
        return;
      }
      setLoginSent(false);
      const result = await requestClubAccess(email, mailingConsent);
      setAlreadyMember(result === "already-member");
      setVerified(result !== "verification-sent");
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
          {loginSent ? <p className="text-foreground">שלחנו לך קישור כניסה למייל. לחצי עליו כדי להיכנס לאזור האישי (בדקי גם בספאם).</p> : <ClubSignupResult verified={verified} alreadyMember={alreadyMember} />}
          <Button variant="outline" onClick={() => setSent(false)}>שליחה מחדש או שינוי מייל</Button>
        </div>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-2" role="tablist">
            <Button type="button" role="tab" aria-selected={mode === "join"} variant={mode === "join" ? "default" : "outline"} onClick={() => { setMode("join"); setError(""); }}>הצטרפות</Button>
            <Button type="button" role="tab" aria-selected={mode === "login"} variant={mode === "login" ? "default" : "outline"} onClick={() => { setMode("login"); setError(""); }}>כבר חברה? כניסה</Button>
          </div>
          <p className="text-muted-foreground mb-7">{mode === "login" ? "הזיני את המייל שאיתו נרשמת ונשלח לך קישור כניסה לאזור האישי." : "הצטרפות במייל בלבד — ללא סיסמה."}</p>
          <form onSubmit={submit} className="space-y-4 text-right">
            <Label htmlFor="club-email">המייל שלך</Label>
            <Input id="club-email" type="email" autoComplete="email" dir="ltr" required maxLength={255} value={email} onChange={(event) => setEmail(event.target.value)} />
            {mode === "join" && <ClubMailingConsent id="club-mailing" checked={mailingConsent} onChange={setMailingConsent} />}
            <Button type="submit" disabled={loading || (mode === "join" && !mailingConsent)} className="w-full h-12 bg-gradient-gold text-primary-foreground font-bold">
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : mode === "login" ? "שלחי לי קישור כניסה" : "הצטרפי למועדון"}
            </Button>
            <p className="text-sm text-muted-foreground text-center">נשלח לך קישור אישור למייל.</p>
          </form>
        </>
      )}
      {error && <p role="alert" className="mt-4 text-destructive">{error}</p>}
    </main>
  );
}