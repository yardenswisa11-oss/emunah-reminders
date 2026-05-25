import { Link } from "react-router-dom";
import { Instagram } from "lucide-react";
import { CartDrawer } from "./CartDrawer";
import logoShop from "@/assets/logo-shop.png";

const INSTAGRAM_URL = "https://www.instagram.com/bemunashlema";

export const ShopHeader = () => {
  return (
    <header
      dir="rtl"
      className="sticky top-0 z-40 w-full border-b border-gold/20 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80"
    >
      <div className="max-w-7xl mx-auto px-4 h-24 md:h-28 flex items-center justify-between gap-4">
        <Link to="/shop" className="flex items-center gap-2 shrink-0">
          <img
            src={logoShop}
            alt="מטפחות מעוצבות"
            className="h-20 md:h-24 w-auto object-contain"
          />
        </Link>

        <div className="flex items-center gap-2">
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="עקבי אחרינו באינסטגרם"
            className="inline-flex items-center justify-center h-10 w-10 rounded-full border border-gold/30 text-gold hover:bg-gold/10 transition-colors"
          >
            <Instagram className="h-5 w-5" />
          </a>
          <CartDrawer />
        </div>
      </div>
    </header>
  );
};

export default ShopHeader;
