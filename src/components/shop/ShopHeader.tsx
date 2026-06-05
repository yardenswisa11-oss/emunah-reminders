import { Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { Instagram, Search, Heart, X } from "lucide-react";
import { CartDrawer } from "./CartDrawer";
import { useWishlistStore } from "@/stores/wishlistStore";
import { Badge } from "@/components/ui/badge";
import logoShop from "@/assets/logo-shop.png";

const INSTAGRAM_URL = "https://www.instagram.com/bemunashlema";

export const ShopHeader = () => {
  const wishCount = useWishlistStore((s) => s.ids.length);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    navigate(`/shop?q=${encodeURIComponent(q.trim())}`);
    setSearchOpen(false);
    setQ("");
  };

  return (
    <header
      dir="rtl"
      className={`sticky top-0 z-40 w-full border-b transition-all duration-500 ${
        scrolled
          ? "bg-white border-gold/40 shadow-md backdrop-blur-md"
          : "bg-black border-gold/20"
      }`}
    >
      {/* Announcement bar */}
      <div className="bg-gradient-to-l from-gold-dark via-gold to-gold-dark py-1.5 text-center text-[11px] font-bold text-black tracking-wider font-shop-body">
        ✨ משלוח חינם בהזמנה מעל ₪200 · החזרה חינם תוך 14 יום ✨
      </div>

      <div className={`max-w-7xl mx-auto px-4 flex items-center justify-between gap-4 transition-all duration-500 ${scrolled ? "h-20 md:h-24" : "h-24 md:h-32"}`}>
        <Link to="/shop" className="flex items-center gap-3 shrink-0">
          <img
            src={logoShop}
            alt="באמונה שלמה"
            style={{
              filter: scrolled
                ? "brightness(0) saturate(100%) invert(58%) sepia(73%) saturate(580%) hue-rotate(7deg) brightness(92%) contrast(92%)"
                : "drop-shadow(0 2px 8px rgba(212,175,55,0.35))",
            }}
            className={`w-auto object-contain transition-all duration-500 ${scrolled ? "h-16 md:h-20" : "h-20 md:h-28"} origin-center`}
          />
          <div className="flex flex-col items-start leading-tight">
            <span className={`font-shop font-extrabold tracking-wide text-xs md:text-sm ${scrolled ? "text-gold-dark" : "text-gold"}`}>
              מטפחות מעוצבות
            </span>
            <span className={`font-shop-body text-[10px] md:text-[11px] ${scrolled ? "text-black/70" : "text-warm-white/80"}`}>
              כי המטפחת שלך היא הכתר שלך
            </span>
          </div>
        </Link>

        <nav className={`hidden md:flex items-center gap-7 font-shop-body text-sm transition-colors ${scrolled ? "text-black/80" : "text-warm-white/90"}`}>
          <Link to="/shop" className="hover:text-gold transition-colors">חנות</Link>
          <Link to="/shop?cat=new" className="hover:text-gold transition-colors">חדש</Link>
          <Link to="/about" className="hover:text-gold transition-colors">אודות</Link>
          <Link to="/wishlist" className="hover:text-gold transition-colors">מועדפים</Link>
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="hover:text-gold transition-colors">אינסטגרם</a>
        </nav>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="חיפוש"
            className="inline-flex items-center justify-center h-10 w-10 rounded-full border border-gold/30 text-gold hover:bg-gold/10 transition-colors"
          >
            {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </button>
          <Link
            to="/wishlist"
            aria-label="מועדפים"
            className="relative inline-flex items-center justify-center h-10 w-10 rounded-full border border-gold/30 text-gold hover:bg-gold/10 transition-colors"
          >
            <Heart className="h-5 w-5" />
            {wishCount > 0 && (
              <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-[10px] bg-gold text-black border border-black">
                {wishCount}
              </Badge>
            )}
          </Link>
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="עקבי אחרינו באינסטגרם"
            className="hidden sm:inline-flex items-center justify-center h-10 w-10 rounded-full border border-gold/30 text-gold hover:bg-gold/10 transition-colors"
          >
            <Instagram className="h-5 w-5" />
          </a>
          <CartDrawer />
        </div>
      </div>

      {/* Search panel */}
      {searchOpen && (
        <div className="border-t border-gold/20 bg-black">
          <form onSubmit={submit} className="max-w-3xl mx-auto px-4 py-4 flex gap-2">
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="חפשי מטפחת, צבע, סגנון..."
              className="flex-1 h-12 rounded-full border border-gold/30 bg-black/60 px-5 text-warm-white placeholder:text-warm-white/40 font-shop-body focus:outline-none focus:border-gold transition-colors"
            />
            <button
              type="submit"
              className="h-12 px-6 rounded-full bg-gradient-gold text-black font-shop font-bold shadow-gold hover:shadow-gold-lg transition-all"
            >
              חפשי
            </button>
          </form>
        </div>
      )}
    </header>
  );
};

export default ShopHeader;
