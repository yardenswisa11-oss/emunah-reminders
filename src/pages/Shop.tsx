import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ShopFooter from "@/components/shop/ShopFooter";
import { ProductCard } from "@/components/shop/ProductCard";
import ShopHeader from "@/components/shop/ShopHeader";
import NewsletterPopup from "@/components/shop/NewsletterPopup";
import { Loader2, ShoppingBag, Sparkles, Truck, ShieldCheck, RotateCcw, Crown, MessageCircle } from "lucide-react";
import {
  ShopifyProduct,
  storefrontApiRequest,
  STOREFRONT_PRODUCTS_QUERY,
} from "@/lib/shopify";
import heroBanner from "@/assets/hero-collection-banner.jpg";
import catLace from "@/assets/cat-lace.jpg";
import catSequins from "@/assets/cat-sequins.jpg";
import catDaily from "@/assets/cat-daily.jpg";
import catEvening from "@/assets/cat-evening.jpg";
import catSilk from "@/assets/cat-silk.jpg";
import catShabbat from "@/assets/cat-shabbat.jpg";


type SortKey = "featured" | "price-asc" | "price-desc" | "name";

const Shop = () => {
  const [products, setProducts] = useState<ShopifyProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCat, setActiveCat] = useState<string>("all");
  const [sort, setSort] = useState<SortKey>("featured");
  const [params] = useSearchParams();
  const searchQ = params.get("q")?.toLowerCase() || "";
  const catParam = params.get("cat");

  useEffect(() => {
    document.title = "חנות מטפחות יוקרה | באמונה שלמה";
    (async () => {
      try {
        const data = await storefrontApiRequest(STOREFRONT_PRODUCTS_QUERY, { first: 50 });
        setProducts(data?.data?.products?.edges || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (catParam) setActiveCat(catParam);
  }, [catParam]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.node.productType && set.add(p.node.productType));
    return Array.from(set);
  }, [products]);

  // קטגוריות קבועות - יוצגו תמיד גם ללא מוצרים משוייכים
  const staticCategories = useMemo(
    () => [
      { key: "lace", label: "תחרה", subtitle: "אלגנטיות", img: catLace, match: ["תחרה", "lace"] },
      { key: "sequins", label: "פייטים", subtitle: "נוצצות", img: catSequins, match: ["פייטים", "sequins", "נצנצים"] },
      { key: "evening", label: "ערב", subtitle: "אירועים", img: catEvening, match: ["ערב", "evening", "אירוע"] },
      { key: "silk", label: "משי", subtitle: "יוקרה", img: catSilk, match: ["משי", "silk"] },
      { key: "shabbat", label: "שבת וחג", subtitle: "מיוחד", img: catShabbat, match: ["שבת", "חג", "shabbat"] },
      { key: "daily", label: "יומיומי", subtitle: "לכל יום", img: catDaily, match: ["יומיומי", "daily", "casual"] },
    ],
    []
  );

  const matchesStaticCat = (p: ShopifyProduct, cat: { match: string[] }) => {
    const hay = `${p.node.title} ${p.node.productType || ""} ${(p.node.tags || []).join(" ")}`.toLowerCase();
    return cat.match.some((m) => hay.includes(m.toLowerCase()));
  };

  const filtered = useMemo(() => {
    let list = [...products];
    if (activeCat === "new") {
      list = list.filter((p) => p.node.tags?.some((t) => ["new", "חדש"].includes(t)));
    } else if (activeCat !== "all") {
      const staticCat = staticCategories.find((s) => s.key === activeCat);
      if (staticCat) {
        list = list.filter((p) => matchesStaticCat(p, staticCat));
      } else {
        list = list.filter((p) => p.node.productType === activeCat);
      }
    }
    if (searchQ) {
      list = list.filter(
        (p) =>
          p.node.title.toLowerCase().includes(searchQ) ||
          p.node.description?.toLowerCase().includes(searchQ)
      );
    }
    switch (sort) {
      case "price-asc":
        list.sort(
          (a, b) =>
            parseFloat(a.node.priceRange.minVariantPrice.amount) -
            parseFloat(b.node.priceRange.minVariantPrice.amount)
        );
        break;
      case "price-desc":
        list.sort(
          (a, b) =>
            parseFloat(b.node.priceRange.minVariantPrice.amount) -
            parseFloat(a.node.priceRange.minVariantPrice.amount)
        );
        break;
      case "name":
        list.sort((a, b) => a.node.title.localeCompare(b.node.title, "he"));
        break;
    }
    return list;
  }, [products, activeCat, searchQ, sort, staticCategories]);


  return (
    <div className="min-h-screen bg-background font-shop-body">
      <ShopHeader />



      {/* HERO */}
      <section dir="rtl" className="relative overflow-hidden border-b border-gold/20">
        <div className="absolute inset-0">
          <img
            src={heroBanner}
            alt="קולקציה חדשה - דוגמנית עם מטפחת פרימיום זהב ופייטים"
            width={1920}
            height={1080}
            className="h-full w-full object-cover object-top md:object-center"
          />
          {/* Mobile: dark only at bottom so the model/image is visible at top */}
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-transparent md:hidden" />
          {/* Desktop: side gradient as before */}
          <div className="absolute inset-0 hidden md:block bg-gradient-to-l from-black/90 via-black/55 to-black/20" />
          <div className="absolute inset-0 hidden md:block bg-gradient-to-t from-black via-black/30 to-transparent" />
        </div>
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold to-transparent" />

        {/* Mobile: tall hero with text pinned to bottom; Desktop: original centered layout */}
        <div className="relative max-w-7xl mx-auto px-4 min-h-[70vh] md:min-h-0 flex flex-col justify-end md:block md:py-36 pb-8 pt-10">
          <div className="max-w-2xl text-right">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-black/50 px-4 py-1.5 mb-4 md:mb-6 backdrop-blur">
              <Crown className="h-3.5 w-3.5 text-gold" />
              <span className="text-[11px] tracking-[0.25em] uppercase text-gold font-shop font-semibold">
                קולקציה חדשה
              </span>
            </div>
            <p className="mt-4 md:mt-5 text-sm md:text-lg text-warm-white/90 max-w-xl leading-relaxed">
              קולקציית פרימיום חדשה — תחרה, פייטים ועיטורי זהב בעבודת יד. אלגנטיות שמכתירה אותך.
            </p>
            <div className="mt-6 md:mt-8 flex items-center gap-3 flex-wrap">
              <a
                href="#products"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-gold px-7 py-3 text-sm font-shop font-bold text-black shadow-gold hover:shadow-gold-lg transition-all"
              >
                <Sparkles className="h-4 w-4" />
                גלי את הקולקציה
              </a>
              <a
                href="#categories"
                className="inline-flex items-center gap-2 rounded-full border border-gold/60 bg-black/50 backdrop-blur px-7 py-3 text-sm font-shop font-bold text-gold hover:bg-gold/10 transition-all"
              >
                קטגוריות
              </a>
            </div>
          </div>
        </div>

        {/* Trust strip */}
        <div className="relative border-t border-gold/15 bg-black/60 backdrop-blur">
          <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-3 px-4 py-5 text-center">
            {[
              { icon: Truck, label: "משלוח חינם מעל ₪200" },
              { icon: RotateCcw, label: "החזרה חינם 14 יום" },
              { icon: ShieldCheck, label: "תשלום מאובטח" },
              { icon: Crown, label: "איכות פרימיום" },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center justify-center gap-2 text-warm-white/85">
                <Icon className="h-4 w-4 text-gold shrink-0" />
                <span className="text-xs md:text-sm">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 py-12" dir="rtl">
        {/* Categories - Image Cards */}
        {categories.length > 0 && (
          <div id="categories" className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-shop text-2xl md:text-3xl font-bold text-gold">קטגוריות</h2>
              {activeCat !== "all" && (
                <button
                  onClick={() => setActiveCat("all")}
                  className="text-xs md:text-sm text-warm-white/70 hover:text-gold transition-colors font-shop-body"
                >
                  הצג הכל ✕
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
              {[
                {
                  key: "all",
                  label: "כל הקולקציה",
                  subtitle: "מטפחות לכל אירוע",
                  img: products[0]?.node.images.edges[0]?.node.url,
                },
                {
                  key: "new",
                  label: "חדש",
                  subtitle: "הגיע עכשיו",
                  img: products.find((p) => p.node.tags?.some((t) => ["new", "חדש"].includes(t)))?.node.images.edges[0]?.node.url
                    || products[1]?.node.images.edges[0]?.node.url,
                },
                ...categories.map((c) => ({
                  key: c,
                  label: c,
                  subtitle: "קולקציה",
                  img: products.find((p) => p.node.productType === c)?.node.images.edges[0]?.node.url,
                })),
              ].map((c) => (
                <button
                  key={c.key}
                  onClick={() => {
                    setActiveCat(c.key);
                    document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className={`group relative aspect-square overflow-hidden rounded-2xl border transition-all ${
                    activeCat === c.key
                      ? "border-gold shadow-gold-lg ring-2 ring-gold/40"
                      : "border-gold/20 hover:border-gold/60 hover:shadow-gold"
                  }`}
                >
                  {c.img ? (
                    <img
                      src={c.img}
                      alt={c.label}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-black via-zinc-900 to-gold/20" />
                  )}
                  {/* Inner gold frame like reference */}
                  <div className="absolute inset-2 md:inset-3 border border-gold/40 rounded-xl pointer-events-none" />
                  {/* Dark overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/10" />
                  {/* Text */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
                    <h3 className="font-shop text-lg md:text-2xl font-bold text-warm-white drop-shadow-lg tracking-wide">
                      {c.label}
                    </h3>
                    <p className="mt-1 text-[10px] md:text-xs text-gold/90 tracking-[0.2em] uppercase font-shop">
                      {c.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}


        {/* Toolbar */}
        <div id="products" className="flex flex-wrap items-center justify-between gap-3 mb-6 border-b border-gold/15 pb-4">
          <p className="text-sm text-warm-white/70 font-shop-body">
            {loading ? "טוען..." : `${filtered.length} ${filtered.length === 1 ? "מוצר" : "מוצרים"}`}
            {searchQ && (
              <span className="mr-2 text-gold">· חיפוש: "{searchQ}"</span>
            )}
          </p>
          <div className="flex items-center gap-2">
            <label className="text-xs text-warm-white/60 font-shop-body">מיון:</label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="rounded-full border border-gold/30 bg-black/60 px-4 py-2 text-sm text-warm-white font-shop-body focus:outline-none focus:border-gold transition-colors"
            >
              <option value="featured">מומלצים</option>
              <option value="price-asc">מחיר: מהנמוך לגבוה</option>
              <option value="price-desc">מחיר: מהגבוה לנמוך</option>
              <option value="name">לפי שם</option>
            </select>
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-gold" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 space-y-4">
            <ShoppingBag className="h-16 w-16 text-muted-foreground mx-auto" />
            <h2 className="text-2xl font-shop font-bold text-warm-white">לא נמצאו מוצרים</h2>
            <p className="text-muted-foreground max-w-md mx-auto font-shop-body">
              נסי לשנות את הסינון או החיפוש.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 md:gap-6">
            {filtered.map((p) => (
              <ProductCard key={p.node.id} product={p} />
            ))}
          </div>
        )}

        {/* Editorial banner */}
        <section className="mt-20 relative overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-l from-black via-black/95 to-gold/10 p-8 md:p-14">
          <div className="absolute -top-20 -left-20 h-64 w-64 rounded-full bg-gold/10 blur-3xl" />
          <div className="absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-gold/10 blur-3xl" />
          <div className="relative grid md:grid-cols-2 gap-8 items-center">
            <div className="space-y-4 text-right">
              <p className="text-[11px] uppercase tracking-[0.3em] text-gold font-shop font-semibold">
                סיפור המותג
              </p>
              <h3 className="font-shop text-3xl md:text-4xl font-bold text-warm-white leading-tight">
                כל מטפחת היא סיפור<br />
                <span className="text-gold">של אישה שמכתירה את עצמה</span>
              </h3>
              <p className="text-warm-white/75 leading-relaxed font-shop-body">
                בחרנו לעצב מטפחות שיגרמו לכל אישה להרגיש כמו מלכה — בבחירת הבדים, בתפירה, בכל פרט.
                כי הכבוד שאת נותנת לעצמך מתחיל באיך שאת מרגישה.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { n: "100%", l: "איכות" },
                { n: "14", l: "ימי החזרה" },
                { n: "5★", l: "שירות" },
              ].map((s) => (
                <div
                  key={s.l}
                  className="rounded-2xl border border-gold/30 bg-black/50 px-3 py-6 text-center"
                >
                  <p className="font-shop text-3xl md:text-4xl font-extrabold text-gold">{s.n}</p>
                  <p className="text-[11px] uppercase tracking-wider text-warm-white/70 mt-1">{s.l}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <ShopFooter />

      {/* WhatsApp Floating Button */}
      <a
        href="https://wa.me/972527020318?text=%D7%94%D7%99%D7%99!%20%D7%A8%D7%90%D7%99%D7%AA%D7%99%20%D7%90%D7%AA%20%D7%94%D7%97%D7%A0%D7%95%D7%AA%20%D7%91%D7%90%D7%AA%D7%A8%20%D7%91%D7%90%D7%9E%D7%95%D7%A0%D7%94%20%D7%A9%D7%9C%D7%9E%D7%94%20%D7%95%D7%99%D7%A9%20%D7%9C%D7%99%20%D7%A9%D7%90%D7%9C%D7%94%20%F0%9F%98%8A"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="שלחי הודעה בווצאפ"
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-[#25D366] pl-3 pr-5 py-3 text-white shadow-lg shadow-[#25D366]/30 hover:shadow-xl hover:shadow-[#25D366]/40 hover:scale-105 transition-all duration-300 font-shop-body font-bold"
      >
        {/* WhatsApp brand icon (speech bubble with phone) */}
        <svg
          viewBox="0 0 24 24"
          className="h-7 w-7 shrink-0"
          fill="currentColor"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
        <span className="hidden sm:inline">שלחי הודעה</span>
      </a>
      <NewsletterPopup />
    </div>
  );
};

export default Shop;
