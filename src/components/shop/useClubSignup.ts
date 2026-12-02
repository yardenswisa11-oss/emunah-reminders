import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { joinClubByEmail } from "@/lib/clubJoin.functions";
import { requestClubAccess } from "@/lib/clubRegistration";
import { verifyClubOtp } from "@/lib/clubOtp";

export function useClubSignup() {
  const join = useServerFn(joinClubByEmail);
  const [pendingEmail, setPendingEmail] = useState("");
  const [code, setCode] = useState("");
  const [resending, setResending] = useState(false);
  const [resendError, setResendError] = useState("");
  const [resendAt, setResendAt] = useState(0);
  async function submit(email: string, consent: boolean) {
    if (!pendingEmail) {
      setPendingEmail(await requestClubAccess(email, consent));
      setResendAt(Date.now() + 60000);
      return null;
    }
    if (!consent) throw new Error("יש לאשר קבלת דיוורים כדי להצטרף למועדון.");
    try { await verifyClubOtp(pendingEmail, code); }
    catch { throw new Error("הקוד שגוי או שפג תוקפו. בדקי את הקוד או בקשי קוד חדש."); }
    const result = await join({ data: { email: pendingEmail, mailingConsent: true } });
    return result.alreadyMember ? "already-member" as const : "joined-member" as const;
  }
  async function resend() {
    if (resending || Date.now() < resendAt) return;
    setResending(true); setResendError(""); setCode("");
    try { await requestClubAccess(pendingEmail, true); setResendAt(Date.now() + 60000); }
    catch (error) { setResendError(error instanceof Error ? error.message : "לא ניתן לשלוח קוד כרגע."); }
    finally { setResending(false); }
  }
  return { pendingEmail, code, setCode, submit, resend, resending, resendError, resendAt };
}