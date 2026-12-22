import { useSamsungInternet } from "@/hooks/useSamsungInternet";
import { Link, useNavigate } from "@/lib/router-compat";
import { useState, useEffect, type ReactNode } from "react";
import { Instagram, Search, Heart, X, Menu, Crown, Sparkles, Tag, Layers, Home, Info, Heart as HeartIcon } from "lucide-react";
import { CartDrawer } from "./CartDrawer";
import { ShopShareButton } from "./ShopShareButton";
import { useWishlistStore } from "@/stores/wishlistStore";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import logoShop from "@/assets/logo-shop.png";
import brideIcon from "@/assets/bride-icon.png";

import { findShopCategory, shopCategoryPath } from "@/lib/shopCategories";
import { TikTokIcon, TIKTOK_URL } from "@/components/shop/TikTokIcon";
import { useFittingAccessStore } from "@/lib/fittingAccessStore";
const INSTAGRAM_URL = "https://www.instagram.com/b.emuna.shlema.store";

const MENU_CATEGORIES: { key: string; label: string; icon: typeof Layers; comingSoon?: boolean; to?: string }[] = [
  { key: "all", label: "כל המטפחות", icon: Layers },
  { key: "new", label: "חדש", icon: Sparkles },
  { key: "evening", label: "מטפחות משולבות חגיגיות", icon: Crown },
  { key: "special", label: "מטפחות בעיצוב מיוחד", icon: Sparkles },
  { key: "premium", label: "מטפחות פרימיום וערב", icon: Crown },
  { key: "daily", label: "מטפחות יומיום", icon: Tag, to: "/daily" },
  { key: "volume", label: "נפחים", icon: Layers },
];

export const ShopHeader = ({ below }: { below?: ReactNode } = {}) => {
  const fittingEmail = useFittingAccessStore((state) => state.email);
  const hydrateFitting = useFittingAccessStore((state) => state.hydrate);
  useEffect(() => { hydrateFitting(); }, [hydrateFitting]);
  const wishCount = useWishlistStore((s) => s.ids.length);
  const menuCategories = MENU_CATEGORIES;
  const [scrolled, setScrolled] = useState(false);
  // Samsung night mode repaints a white header and hides the logo, so the header stays black
  // while it is active; by day Samsung gets the same white header as other browsers.
  const samsung = useSamsungInternet();
  const light = scrolled && !samsung;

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
      className={`sticky top-0 z-40 w-full overflow-x-clip border-b transition-all duration-500 ${
        light
          ? "bg-white border-gold/40 shadow-md backdrop-blur-md"
          : "bg-black border-gold/20"
      }`}
    >
      {/* Announcement bar */}
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event("open-promo-popup"))}
        className="block w-full bg-gradient-gold py-1.5 md:py-2 px-2 text-center text-black font-shop-body leading-tight"
        aria-label="פרטי מבצע ההשקה"
      >
        <span className="sm:hidden text-[12px] font-extrabold">
          👑 מבצע השקה: <span className="inline-block rounded-sm px-1.5 py-0.5 bg-background text-promo-highlight font-extrabold">20% הנחה</span> · לחצי לפרטים
        </span>
        <span className="hidden sm:inline text-sm font-extrabold">
          👑 מבצע השקה: <span className="inline-block rounded-sm px-1.5 py-0.5 bg-background text-promo-highlight font-extrabold">20% הנחה</span> על מטפחות משולבות, בעיצוב מיוחד ופרימיום
        </span>
        <span className="hidden sm:inline text-[11px] md:text-xs font-bold"> | 📦 משלוח חינם מעל 450 ₪</span>
      </button>

      <div className={`max-w-7xl mx-auto px-2 md:px-4 flex items-center justify-between gap-1 md:gap-4 transition-all duration-500 ${scrolled ? "h-16 md:h-20" : "h-20 md:h-24"}`}>
        <Link to="/shop" className="flex items-center shrink-0">
          <img
            src={logoShop}
            alt="באמונה שלמה"
            style={{
              filter: light
                ? "brightness(0) saturate(100%) invert(58%) sepia(73%) saturate(580%) hue-rotate(7deg) brightness(92%) contrast(92%)"
                : "drop-shadow(0 2px 8px rgba(212,175,55,0.35))",
            }}
            className={`w-auto object-contain transition-all duration-500 ${scrolled ? "h-[72px] md:h-[88px]" : "h-20 md:h-24"} origin-center`}
          />
        </Link>

        <nav className={`hidden md:flex items-center gap-7 font-shop-body text-sm transition-colors ${light ? "text-black/80" : "text-warm-white/90"}`}>
          <Link to="/shop" className="hover:text-gold transition-colors">חנות</Link>
          <Link to="/shop?cat=new" className="hover:text-gold transition-colors">חדש</Link>
          <Link to="/about" className="hover:text-gold transition-colors">אודות</Link>
          <Link to="/wishlist" className="hover:text-gold transition-colors">מועדפים</Link>
          <Link to="/gift-card" className="hover:text-gold transition-colors">גיפטקארד</Link>
          <Link to="/club" className="hover:text-gold transition-colors inline-flex items-center gap-1"><Crown className="h-3.5 w-3.5" />מועדון</Link>
          <Link to={fittingEmail ? "/shop?tryon=1" : "/shop-login"} className="hover:text-gold transition-colors">{fittingEmail ? "למדידה" : "כניסה למדידה"}</Link>
          
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="hover:text-gold transition-colors">אינסטגרם</a>
          <a href={TIKTOK_URL} target="_blank" rel="noopener noreferrer" className="hover:text-gold transition-colors">טיקטוק</a>
          <span className={`inline-flex items-center gap-1.5 cursor-default ${light ? "text-gold-dark" : "text-gold"}`}>
            <img src={brideIcon} alt="" width={28} height={28} className="h-7 w-7 object-contain drop-shadow-sm" />
            בקרוב מארזים לכלות
          </span>
        </nav>

        <div className="flex items-center gap-0.5 md:gap-1 shrink-0">
          <ShopShareButton scrolled={light} />
          <Sheet>
            <SheetTrigger asChild>
              <button
                aria-label="תפריט קטגוריות"
                className="inline-flex items-center justify-center h-10 w-10 md:h-11 md:w-11 rounded-full border border-gold bg-gradient-gold text-black shadow-gold hover:scale-105 transition-transform"
              >
                <Menu className="h-5 w-5 md:h-6 md:w-6" strokeWidth={2.5} />
              </button>
            </SheetTrigger>
            <SheetContent side="right" dir="rtl" className="bg-black border-gold/30 text-warm-white w-[300px] sm:w-[360px] overflow-y-auto max-h-screen overscroll-contain">
              <SheetHeader>
                <SheetTitle className="text-gold font-shop text-xl text-right">תפריט</SheetTitle>
              </SheetHeader>
              <div className="mt-6 space-y-6 pb-16">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.25em] text-gold/70 font-shop font-semibold mb-3">קטגוריות</p>
                  <nav className="flex flex-col gap-1">
                    {menuCategories.map((c) =>
                      c.comingSoon ? (
                        <span
                          key={c.key}
                          className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-shop-body text-gold/60 border border-transparent"
                        >
                          <c.icon className="h-4 w-4 text-gold/50" />
                          <span>{c.label} — בקרוב</span>
                        </span>
                      ) : (
                        <SheetClose asChild key={c.key}>
                          <Link
                            to={c.to ?? (findShopCategory(c.key) ? shopCategoryPath(c.key) : `/shop?cat=${c.key}`)}
                            className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-shop-body text-warm-white hover:bg-gold/10 hover:text-gold transition-colors border border-transparent hover:border-gold/30"
                          >
                            <c.icon className="h-4 w-4 text-gold" />
                            <span>{c.label}</span>
                          </Link>
                        </SheetClose>
                      )
                    )}
                  </nav>
                </div>
                <div className="border-t border-gold/20 pt-4">
                  <p className="text-[11px] uppercase tracking-[0.25em] text-gold/70 font-shop font-semibold mb-3">ניווט</p>
                  <nav className="flex flex-col gap-1">
                    <SheetClose asChild>
                      <Link to="/shop" className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm hover:bg-gold/10 hover:text-gold transition-colors">
                        <Home className="h-4 w-4 text-gold" /> חנות
                      </Link>
                    </SheetClose>
                    <SheetClose asChild>
                      <Link to="/about" className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm hover:bg-gold/10 hover:text-gold transition-colors">
                        <Info className="h-4 w-4 text-gold" /> אודות
                      </Link>
                    </SheetClose>
                    <SheetClose asChild>
                      <Link to="/wishlist" className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm hover:bg-gold/10 hover:text-gold transition-colors">
                        <HeartIcon className="h-4 w-4 text-gold" /> מועדפים
                      </Link>
                    </SheetClose>
                    <SheetClose asChild>
                      <Link to="/club" className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm hover:bg-gold/10 hover:text-gold transition-colors">
                        <Crown className="h-4 w-4 text-gold" /> מועדון לקוחות
                      </Link>
                    </SheetClose>
                    <SheetClose asChild>
                      <Link to={fittingEmail ? "/shop?tryon=1" : "/shop-login"} className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm hover:bg-gold/10 hover:text-gold transition-colors">
                        <Sparkles className="h-4 w-4 text-gold" /> {fittingEmail ? "למדידה" : "כניסה למדידה"}
                      </Link>
                    </SheetClose>
                    <span className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-gold/80">
                      <img src={brideIcon} alt="" width={32} height={32} className="h-8 w-8 object-contain" />
                      בקרוב מארזים לכלות
                    </span>
                    <a
                      href={INSTAGRAM_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm hover:bg-gold/10 hover:text-gold transition-colors"
                    >
                      <Instagram className="h-4 w-4 text-gold" /> אינסטגרם
                    </a>
                    <a
                      href={TIKTOK_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm hover:bg-gold/10 hover:text-gold transition-colors"
                    >
                      <TikTokIcon className="h-4 w-4 text-gold" /> טיקטוק
                    </a>
                  </nav>
                </div>
              </div>
            </SheetContent>
          </Sheet>
          <button
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="חיפוש"
            className="inline-flex items-center justify-center h-9 w-9 md:h-10 md:w-10 rounded-full border border-gold/30 text-gold hover:bg-gold/10 transition-colors"
          >
            {searchOpen ? <X className="h-[18px] w-[18px] md:h-5 md:w-5" /> : <Search className="h-[18px] w-[18px] md:h-5 md:w-5" />}
          </button>
          <Link
            to="/wishlist"
            aria-label="מועדפים"
            className="relative inline-flex items-center justify-center h-9 w-9 md:h-10 md:w-10 rounded-full border border-gold/30 text-gold hover:bg-gold/10 transition-colors"
          >
            <Heart className="h-[18px] w-[18px] md:h-5 md:w-5" />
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
            className="inline-flex items-center justify-center h-9 w-9 md:h-10 md:w-10 rounded-full border border-gold/30 text-gold hover:bg-gold/10 transition-colors"
          >
            <Instagram className="h-[18px] w-[18px] md:h-5 md:w-5" />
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
              className="flex-1 h-12 rounded-full border border-gold/30 bg-black/60 px-5 text-warm-white placeholder:text-warm-white/40 font-shop-body focus:outline-hidden focus:border-gold transition-colors"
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
      {below}
    </header>
  );
};

export default ShopHeader;
