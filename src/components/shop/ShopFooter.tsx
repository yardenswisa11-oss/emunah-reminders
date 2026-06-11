import { Link } from "react-router-dom";
import { Instagram, ShoppingBag } from "lucide-react";
import logoShop from "@/assets/logo-shop.png";
import FeedbackButton from "@/components/FeedbackButton";

const INSTAGRAM_URL = "https://www.instagram.com/bemunashlema";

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

        {/* Contact */}
        <div className="space-y-3">
          <h4 className="text-gold font-heading font-bold text-lg">צרי קשר</h4>
          <div className="flex md:justify-start justify-center gap-3">
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="אינסטגרם"
              className="inline-flex items-center justify-center h-10 w-10 rounded-full border border-gold/30 text-gold hover:bg-gold/10 transition-colors"
            >
              <Instagram className="h-5 w-5" />
            </a>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              aria-label="אימייל"
              className="inline-flex items-center justify-center h-10 w-10 rounded-full border border-gold/30 text-gold hover:bg-gold/10 transition-colors"
            >
              <Mail className="h-5 w-5" />
            </a>
          </div>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="block text-sm text-warm-white/80 hover:text-gold transition-colors break-all"
          >
            {CONTACT_EMAIL}
          </a>
        </div>
      </div>

      <div className="mt-10 pt-6 border-t border-gold/15 text-center text-xs text-warm-white/60">
        © {new Date().getFullYear()} באמונה שלמה · כל הזכויות שמורות | ט.ל.ח
      </div>
    </div>
  </footer>
);

export default ShopFooter;
