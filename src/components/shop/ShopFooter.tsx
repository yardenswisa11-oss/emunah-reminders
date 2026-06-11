import { Link } from "react-router-dom";
import { Instagram, ShoppingBag } from "lucide-react";
import logoShop from "@/assets/logo-shop.png";
import FeedbackButton from "@/components/FeedbackButton";

const INSTAGRAM_HANDLE = "b.emuna.shlema.store";
const INSTAGRAM_URL = `https://www.instagram.com/${INSTAGRAM_HANDLE}`;

const ShopFooter = () => (
  <footer dir="rtl" className="bg-black text-warm-white py-12 px-4 border-t border-gold/20">
    <div className="container max-w-5xl mx-auto">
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
                <ShoppingBag className="h-4 w-4" />
                לחנות
              </Link>
            </li>
            <li>
              <Link to="/about" className="text-warm-white/90 hover:text-gold transition-colors">
                אודות
              </Link>
            </li>
            <li>
              <Link to="/returns" className="text-warm-white/90 hover:text-gold transition-colors">
                מדיניות החזרות וביטולים
              </Link>
            </li>
            <li>
              <Link to="/terms" className="text-warm-white/90 hover:text-gold transition-colors">
                תקנון השימוש
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="text-warm-white/90 hover:text-gold transition-colors">
                מדיניות פרטיות
              </Link>
            </li>
            <li>
              <Link to="/accessibility" className="text-warm-white/90 hover:text-gold transition-colors">
                הצהרת נגישות
              </Link>
            </li>
          </ul>
        </div>

        {/* Instagram */}
        <div className="space-y-3">
          <h4 className="text-gold font-heading font-bold text-lg">עקבו אחרינו באינסטגרם</h4>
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
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="aspect-square rounded-md bg-gradient-to-br from-pink-500/30 via-purple-500/30 to-orange-400/30 border border-gold/10 flex items-center justify-center"
                >
                  <Instagram className="h-4 w-4 text-warm-white/50" />
                </div>
              ))}
            </div>
            <div className="mt-3 text-center text-xs font-semibold text-gold group-hover:underline">
              עקבו עכשיו ←
            </div>
          </a>
          <div className="flex md:justify-start justify-center pt-2">
            <FeedbackButton variant="support" />
          </div>
        </div>
      </div>

      <div className="mt-10 pt-6 border-t border-gold/15 text-center text-xs text-warm-white/60">
        © {new Date().getFullYear()} באמונה שלמה · כל הזכויות שמורות | ט.ל.ח
      </div>
    </div>
  </footer>
);

export default ShopFooter;
