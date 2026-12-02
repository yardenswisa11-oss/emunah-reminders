import { Link } from "@/lib/router-compat";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Sparkles, Gift, Loader2 } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { useClubSignup } from "./useClubSignup";
import ClubOtpFields from "./ClubOtpFields";
import { Button } from "@/components/ui/button";
import ClubMailingConsent from "./ClubMailingConsent";
import ClubSignupResult from "./ClubSignupResult";
import { AUTO_POPUPS_ENABLED } from "./PromoPopup";

const STORAGE_KEY = "newsletter_popup_v1";

export const NewsletterPopup = () => {
  const signup = useClubSignup();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [alreadyMember, setAlreadyMember] = useState(false);
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mailingConsent, setMailingConsent] = useState(false);

  useEffect(() => {
    const openHandler = () => {
      setSubmitted(false);
      setAlreadyMember(false);
      setOpen(true);
    };
    window.addEventListener("open-newsletter-popup", openHandler);

    // Wait until the promo popup is closed so the two never open together.
    let t: ReturnType<typeof setTimeout> | undefined;
    // Never auto-open during gift-card or checkout flows.
    const blocked = () => /^\/(gift|checkout)/.test(window.location.pathname);
    const show = () => {
      if (!blocked() && !document.querySelector('[role="dialog"][data-state="open"]')) setOpen(true);
    };
    const afterPromo = () => {
      if (t) clearTimeout(t);
      t = setTimeout(show, 15000);
    };
    try {
      const seen = localStorage.getItem(STORAGE_KEY);
      const promoAlreadyShown = sessionStorage.getItem("promo_popup_shown_v1");
      if (AUTO_POPUPS_ENABLED && !seen) {
        if (promoAlreadyShown) t = setTimeout(show, 8000);
        else window.addEventListener("promo-popup-closed", afterPromo, { once: true });
      }
    } catch {}

    return () => {
      window.removeEventListener("open-newsletter-popup", openHandler);
      window.removeEventListener("promo-popup-closed", afterPromo);
      if (t) clearTimeout(t);
    };
  }, []);

  const close = () => {
    setOpen(false);
    try { localStorage.setItem(STORAGE_KEY, "1"); } catch {}
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      toast.error("נא להזין כתובת מייל תקינה");
      return;
    }
    setLoading(true);
    try {
      const result = await signup.submit(email, mailingConsent);
      if (!result) return;
      setAlreadyMember(result === "already-member");
      setVerified(true);
      if (result === "already-member") toast.success("את כבר חברת מועדון 💛");
      try { localStorage.setItem(STORAGE_KEY, "1"); } catch {}
      setSubmitted(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "ההרשמה נכשלה, נסי שוב");
    } finally {
      setLoading(false);
    }
  };


  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) close(); }}>
      <DialogContent dir="rtl" className="max-w-md border-gold/40 bg-gradient-to-b from-black via-black to-navy-deep text-warm-white overflow-hidden">
        <div className="absolute -top-16 -right-16 h-40 w-40 rounded-full bg-gold/20 blur-3xl" />
        <div className="absolute -bottom-16 -left-16 h-40 w-40 rounded-full bg-gold/10 blur-3xl" />

        {!submitted ? (
          <div className="relative text-center space-y-4 py-2">
            <div className="mx-auto h-14 w-14 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
              <Sparkles className="h-7 w-7 text-black" />
            </div>
            <DialogTitle className="font-shop text-2xl text-gold text-center">
              10% הנחה במתנה ✨
            </DialogTitle>
            <DialogDescription className="font-shop-body text-warm-white/80 text-center">
              הצטרפי למשפחת באמונה שלמה<br/>וקבלי הנחה לרכישה הראשונה
            </DialogDescription>

            <form onSubmit={submit} className="space-y-3 pt-2">
              <input
                type="email"
                disabled={!!signup.pendingEmail}
                required
                maxLength={255}
                aria-label="המייל שלך"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="המייל שלך"
                className="w-full h-12 rounded-full border border-gold/40 bg-black/60 px-5 text-warm-white placeholder:text-warm-white/40 font-shop-body text-center focus:outline-hidden focus:border-gold"
              />
              <ClubMailingConsent id="popup-club-mailing" checked={mailingConsent} onChange={setMailingConsent} />
              {signup.pendingEmail && <ClubOtpFields signup={signup} id="popup-club-code" />}
              <Button
                type="submit"
                disabled={loading || !mailingConsent}
                className="w-full h-12 rounded-full bg-gradient-gold text-black font-shop font-bold shadow-gold hover:shadow-gold-lg transition-all disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : signup.pendingEmail ? "אימות והצטרפות למועדון" : "שלחי קוד אימות"}
              </Button>
              <button
                type="button"
                onClick={close}
                className="text-xs text-warm-white/50 hover:text-warm-white/80 font-shop-body"
              >
                לא תודה, אמשיך לגלוש
              </button>
            </form>
          </div>
        ) : (
          <div className="relative text-center space-y-4 py-2">
            <div className="mx-auto h-14 w-14 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
              <Gift className="h-7 w-7 text-black" />
            </div>
            <DialogTitle className="font-shop text-2xl text-gold text-center">
              מועדון באמונה שלמה
            </DialogTitle>
            <ClubSignupResult verified={verified} alreadyMember={alreadyMember} />
            <button
              onClick={close}
              className="w-full h-11 rounded-full border border-gold/40 text-gold font-shop-body hover:bg-gold/10 transition-colors"
            >
              להתחיל לקנות
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default NewsletterPopup;
