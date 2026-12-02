import { Link } from "@/lib/router-compat";
import { Instagram, ShoppingBag, Gift, Sparkles, Loader2, Check, Mail } from "lucide-react";
import { TikTokIcon, TIKTOK_URL, TIKTOK_HANDLE } from "@/components/shop/TikTokIcon";
import { SHOP_EMAIL, SHOP_EMAIL_HREF } from "@/lib/contact";
import { useState } from "react";
import logoShop from "@/assets/logo-shop.png";
import FeedbackButton from "@/components/FeedbackButton";
import PaymentMethods from "@/components/shop/PaymentMethods";
import { useClubSignup } from "./useClubSignup";
import ClubOtpFields from "./ClubOtpFields";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import ClubMailingConsent from "./ClubMailingConsent";
import ClubSignupResult from "./ClubSignupResult";

const INSTAGRAM_HANDLE = "b.emuna.shlema.store";
const INSTAGRAM_URL = `https://www.instagram.com/${INSTAGRAM_HANDLE}`;

const ShopFooter = () => {
  const signup = useClubSignup();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [alreadyMember, setAlreadyMember] = useState(false);
  const [verified, setVerified] = useState(false);
  const [mailingConsent, setMailingConsent] = useState(false);

  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      toast.error("נא להזין מייל תקין");
      return;
    }
    setLoading(true);
    try {
      const result = await signup.submit(email, mailingConsent);
      if (!result) return;
      setAlreadyMember(result === "already-member");
      setVerified(true);
      setDone(true);
      toast.success(result === "already-member" ? "את כבר חברת מועדון 💛" : "ברוכה הבאה למשפחת באמונה שלמה 💛");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "ההרשמה נכשלה, נסי שוב");
    } finally {
      setLoading(false);
    }
  };

  return (
    <footer dir="rtl" className="bg-black text-warm-white py-12 px-4 border-t border-gold/20">
      <div className="container max-w-6xl mx-auto">
        {/* Loyalty club banner */}
        <div className="mb-12 rounded-2xl border border-gold/30 bg-gradient-to-l from-gold/10 via-black to-gold/10 p-6 md:p-8">
          <div className="grid md:grid-cols-2 gap-6 items-center">
            <div className="text-center md:text-right">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/15 border border-gold/40 text-gold text-[11px] tracking-[0.25em] mb-3">
                <Sparkles className="h-3.5 w-3.5" /> מועדון לקוחות
              </div>
              <h3 className="font-shop text-2xl md:text-3xl text-gold mb-2">10% במתנה להזמנה הראשונה</h3>
              <p className="font-shop-body text-warm-white/80 text-sm">
                הצטרפי למשפחת באמונה שלמה וקבלי הנחה לקנייה הראשונה, עדכונים על קולקציות חדשות ומבצעים בלעדיים.
              </p>
            </div>
            {done ? (
              <ClubSignupResult verified={verified} alreadyMember={alreadyMember} />
            ) : (
              <>
              <form onSubmit={subscribe} className="flex flex-col gap-3">
                <input
                  type="email"
                  disabled={!!signup.pendingEmail}
                  aria-label="המייל שלך"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="המייל שלך"
                  maxLength={255}
                  className="flex-1 h-12 rounded-full border border-gold/40 bg-black/60 px-5 text-warm-white placeholder:text-warm-white/40 font-shop-body text-center focus:outline-hidden focus:border-gold"
                />
                <ClubMailingConsent id="footer-club-mailing" checked={mailingConsent} onChange={setMailingConsent} />
                {signup.pendingEmail && <ClubOtpFields signup={signup} id="footer-club-code" />}
                <Button
                  type="submit"
                  disabled={loading || !mailingConsent}
                  className="h-12 px-6 rounded-full bg-gradient-gold text-black font-shop font-bold shadow-gold hover:shadow-gold-lg transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : signup.pendingEmail ? "אימות והצטרפות למועדון" : "שלחי קוד אימות"}
                </Button>
              </form>
              </>
            )}
          </div>
        </div>

        <div className="grid gap-8 md:grid-cols-3 text-center md:text-right">
          {/* Brand */}
          <div className="space-y-3 flex flex-col items-center md:items-start">
            <img src={logoShop} alt="מטפחות מעוצבות" className="h-20 w-auto object-contain" />
            <p className="text-warm-white/80 text-sm leading-relaxed max-w-xs">
              מטפחות וכיסויי ראש מעוצבים לאישה היהודייה - בצניעות, באיכות ובאהבה.
            </p>
          </div>

          {/* Links */}
          <div className="space-y-3">
            <h4 className="text-gold font-heading font-bold text-lg">ניווט</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/shop" className="text-warm-white/90 hover:text-gold transition-colors inline-flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4" /> לחנות
                </Link>
              </li>
              <li>
                <Link to="/gift-card" className="text-warm-white/90 hover:text-gold transition-colors inline-flex items-center gap-2">
                  <Gift className="h-4 w-4" /> גיפטקארד
                </Link>
              </li>
              <li><Link to="/about" className="text-warm-white/90 hover:text-gold transition-colors">אודות</Link></li>
              <li><Link to="/giving" className="text-warm-white/90 hover:text-gold transition-colors">מיזם החסד 🤍</Link></li>
              <li><Link to="/returns" className="text-warm-white/90 hover:text-gold transition-colors">מדיניות ביטולים והחזרות</Link></li>
              
              <li><Link to="/terms" className="text-warm-white/90 hover:text-gold transition-colors">תקנון השימוש</Link></li>
              <li><Link to="/privacy" className="text-warm-white/90 hover:text-gold transition-colors">מדיניות פרטיות</Link></li>
              <li><Link to="/accessibility" className="text-warm-white/90 hover:text-gold transition-colors">הצהרת נגישות</Link></li>
            </ul>
          </div>

          {/* Instagram */}
          <div className="space-y-3">
            <h4 className="text-gold font-heading font-bold text-lg">עקבו אחרינו</h4>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`אינסטגרם ${INSTAGRAM_HANDLE}`}
              className="group block rounded-xl border border-gold/30 bg-gradient-to-br from-pink-500/10 via-purple-500/10 to-orange-400/10 p-4 hover:border-gold/60 transition-all hover:shadow-lg hover:shadow-gold/10"
            >
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center h-12 w-12 rounded-full bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 text-white shrink-0">
                  <Instagram className="h-6 w-6" />
                </div>
                <div className="text-right flex-1 min-w-0">
                  <div className="text-warm-white font-semibold truncate">@{INSTAGRAM_HANDLE}</div>
                  <div className="text-xs text-warm-white/70">לחצי לעקוב • תוכן חדש מדי שבוע</div>
                </div>
              </div>
              <div className="mt-3 text-center text-xs font-semibold text-gold group-hover:underline">
                עקבו עכשיו ←
              </div>
            </a>
            <a
              href={TIKTOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`טיקטוק ${TIKTOK_HANDLE}`}
              className="flex items-center gap-3 rounded-xl border border-gold/30 p-4 hover:border-gold/60 transition-all"
            >
              <div className="flex items-center justify-center h-12 w-12 rounded-full bg-warm-white text-black shrink-0">
                <TikTokIcon className="h-6 w-6" />
              </div>
              <div className="text-right flex-1 min-w-0">
                <div className="text-warm-white font-semibold truncate">@{TIKTOK_HANDLE}</div>
                <div className="text-xs text-warm-white/70">סרטוני קשירה והשראה בטיקטוק</div>
              </div>
            </a>
            <div className="flex flex-wrap items-center md:justify-start justify-center gap-3 pt-2">
              <FeedbackButton variant="support" />
              <a
                href={SHOP_EMAIL_HREF}
                className="inline-flex items-center gap-1.5 text-sm text-warm-white/90 hover:text-gold transition-colors"
                dir="ltr"
              >
                <Mail className="h-4 w-4 text-gold" />
                {SHOP_EMAIL}
              </a>
            </div>
          </div>
        </div>

        <PaymentMethods variant="compact" className="mt-10 border-t border-gold/20 pt-6" />

        <div className="mt-6 pt-6 border-t border-gold/15 text-center text-xs text-warm-white/60">
          © {new Date().getFullYear()} באמונה שלמה · כל הזכויות שמורות | ט.ל.ח
        </div>
      </div>
    </footer>
  );
};

export default ShopFooter;
