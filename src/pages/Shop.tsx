import { useEffect, useMemo, useState } from "react";
import { useLocation, useSearchParams } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import ShopFooter from "@/components/shop/ShopFooter";
import Testimonials from "@/components/shop/Testimonials";
import GivingBanner from "@/components/shop/GivingBanner";
import VideoGallery from "@/components/shop/VideoGallery";
import { ProductCard } from "@/components/shop/ProductCard";
import ShopHeader from "@/components/shop/ShopHeader";
import StickyCategoryBar from "@/components/shop/StickyCategoryBar";
import NewsletterPopup from "@/components/shop/NewsletterPopup";
import PromoPopup from "@/components/shop/PromoPopup";
import VirtualTryOn from "@/components/shop/VirtualTryOn";
import VirtualTryOnHeroBanner from "@/components/shop/VirtualTryOnHeroBanner";
import PromoBanner from "@/components/shop/PromoBanner";
import CarouselRow from "@/components/shop/CarouselRow";

import ShopBenefits from "@/components/shop/ShopBenefits";
import { DAILY_SCARVES_WHATSAPP_URL } from "@/components/shop/DailyScarvesBanner";
import dailyScarvesModel from "@/assets/daily-scarves-model-small.jpg.asset.json";
import { Loader2, ShoppingBag, Sparkles, Truck, ShieldCheck, RotateCcw, Crown, Gift, Heart, Star } from "lucide-react";
import { Link } from "@/lib/router-compat";
import {
  ShopifyProduct,
  storefrontApiRequest,
  STOREFRONT_PRODUCTS_QUERY,
} from "@/lib/shopify";
import heroBanner from "@/assets/hero-collection-banner.jpg";
import heroVideo from "@/assets/hero-video-short.mp4.asset.json";
import heroPoster from "@/assets/hero-video-poster.jpg.asset.json";
import catLace from "@/assets/cat-lace.jpg";
import catEvening from "@/assets/cat-evening.jpg";
import catShabbat from "@/assets/cat-shabbat.jpg";
import catSpecialDesignAsset from "@/assets/cat-special-design.jpeg.asset.json";
import giftcardBg from "@/assets/giftcard-bg.jpg.asset.json";
import loyaltyBg from "@/assets/loyalty-bg.jpg.asset.json";
import logoShop from "@/assets/logo-shop.png";
import { isScarfProduct } from "@/lib/shopCampaignLinks";
import { SHOP_CATEGORIES, productInCategory, shopCategoryPath } from "@/lib/shopCategories";

const CATEGORY_IMAGES: Record<string, string> = {
  evening: catEvening,
  special: catSpecialDesignAsset.url,
  premium: catLace,
  volume: catShabbat,
};


type SortKey = "featured" | "price-asc" | "price-desc" | "name";

const Shop = () => {
  const [products, setProducts] = useState<ShopifyProduct[]>([]);
  const [loading, setLoading] = useState(true);
  // Unknown on the server and on the first browser pass (so both produce the same page);
  // decided right after, so a phone never downloads the desktop video (and vice versa).
  // Until then the cover photo fills the video's place.
  const [isDesktop, setIsDesktop] = useState<boolean | null>(null);
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 768px)");
    setIsDesktop(mql.matches);
    const onChange = () => setIsDesktop(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  const [activeCat, setActiveCat] = useState<string>("all");
  const [sort, setSort] = useState<SortKey>("featured");
  const [bestsellerIds, setBestsellerIds] = useState<string[]>([]);
  const [categoryOverrides, setCategoryOverrides] = useState<
    Record<string, { image_url?: string | null; label?: string | null; subtitle?: string | null }>
  >({});
  const [params] = useSearchParams();
  const location = useLocation();
  const searchQ = params.get("q")?.toLowerCase() || "";
  const catParam = params.get("cat");

  useEffect(() => {
    supabase
      .from("category_images")
      .select("key, image_url, label, subtitle")
      .then(({ data }) => {
        if (!data) return;
        const map: Record<string, any> = {};
        data.forEach((r: any) => {
          map[r.key] = { image_url: r.image_url, label: r.label, subtitle: r.subtitle };
        });
        setCategoryOverrides(map);
      });
  }, []);

  useEffect(() => {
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
    (async () => {
      const { data, error } = await supabase.rpc("get_bestsellers", { _limit: 12 });
      if (!error && data) setBestsellerIds((data as any[]).map((r) => r.product_id));
    })();
  }, []);

  useEffect(() => {
    setActiveCat(catParam || "all");
  }, [catParam]);

  // A menu link to a category or a search jumps straight to the products,
  // instead of leaving the shopper at the top of the home page.
  useEffect(() => {
    if (!catParam && !searchQ) {
      // plain "/shop" (e.g. the "חנות" link) always opens at the top
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (loading) return;
    const t = window.setTimeout(() => {
      document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 150);
    return () => window.clearTimeout(t);
  }, [loading, catParam, searchQ, location.key]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.node.productType?.forEach((cat) => set.add(cat)));
    return Array.from(set);
  }, [products]);

  // קטגוריות קבועות - יוצגו תמיד גם ללא מוצרים משוייכים
  const staticCategories = useMemo(
    () => SHOP_CATEGORIES.map((c) => ({ ...c, img: CATEGORY_IMAGES[c.key] ?? catLace })),
    []
  );


  // התאמה מדויקת בלבד לפי הקטגוריה שנבחרה בדשבורד (product_type)
  const matchesStaticCat = (p: ShopifyProduct, cat: { match: readonly string[] }) =>
    productInCategory(p.node.productType, cat);

  const filtered = useMemo(() => {
    let list = [...products];
    if (activeCat === "new") {
      list = list.filter((p) => p.node.tags?.some((t) => ["new", "חדש"].includes(t)));
    } else if (activeCat === "scarves") {
      list = list.filter((p) => isScarfProduct(p.node.productType));
    } else if (activeCat !== "all") {
      const staticCat = staticCategories.find((s) => s.key === activeCat);
      if (staticCat) {
        list = list.filter((p) => matchesStaticCat(p, staticCat));
      } else {
        list = list.filter((p) => p.node.productType?.includes(activeCat));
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


  // Scroll to a part of this page without adding "#..." to the address, so the
  // shop keeps one clean address (the links still work before the page is ready).
  const scrollToSection = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const jumpTo = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    scrollToSection(id);
  };

  return (
    <div className="min-h-screen bg-background font-shop-body">
      <ShopHeader
        below={
          <StickyCategoryBar
            watchId="categories"
            items={staticCategories.map((c) => ({ key: c.key, label: categoryOverrides[c.key]?.label || c.label }))}
            onShowAll={() => scrollToSection("products")}
          />
        }
      />
      <PromoBanner />






      {/* HERO */}
      <section dir="rtl" className="relative overflow-hidden border-b border-gold/20 bg-black">
        {/* Blurred full-bleed background using the same video (desktop only) */}
        {/* A still frame is enough here — it's blurred, so no need to download the video twice */}
        <img
          src={heroPoster.url}
          alt=""
          aria-hidden="true"
          decoding="async"
          className="hidden md:block absolute inset-0 w-full h-full object-cover scale-110 blur-3xl opacity-30 pointer-events-none"
        />
        <div className="hidden md:block absolute inset-0 bg-gradient-to-l from-black/85 via-black/60 to-black/85 pointer-events-none" />

        {/* ============ MOBILE HERO (portrait video + overlay text) ============ */}
        <div className="md:hidden relative w-full overflow-hidden" style={{ aspectRatio: "1080 / 1662" }}>
          <img
            src={heroPoster.url}
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            className="absolute left-0 w-full object-cover"
            style={{ height: `${(1920 / 1662) * 100}%`, top: `${-(206 / 1662) * 100}%` }}
          />
          {isDesktop === false && (
            <video
              src={heroVideo.url}
              poster={heroPoster.url}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              className="absolute left-0 w-full"
              style={{ height: `${(1920 / 1662) * 100}%`, top: `${-(206 / 1662) * 100}%` }}
            />
          )}
          <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black via-black/70 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold to-transparent" />
          <div className="absolute inset-x-0 bottom-0">
            <div className="relative px-4 pb-6 pt-10">
              <div className="max-w-2xl text-right">
                <h2 className="font-shop text-4xl font-extrabold text-warm-white leading-tight tracking-tight">
                  מטפחות מעוצבות
                </h2>
                <p className="mt-2 text-lg text-gold font-shop font-semibold tracking-wide">
                  כי המטפחת שלך היא הכתר שלך
                </p>
                <div className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-black/50 px-4 py-1.5 mt-4 mb-4 backdrop-blur-sm">
                  <Crown className="h-3.5 w-3.5 text-gold" />
                  <span className="text-[11px] tracking-[0.25em] uppercase text-gold font-shop font-semibold">
                    קולקציה חדשה
                  </span>
                </div>
                <p className="mt-2 text-sm text-warm-white/90 max-w-xl leading-relaxed">
                  קולקציית פרימיום חדשה — תחרה, פייטים ועיטורי זהב בעבודת יד. אלגנטיות שמכתירה אותך.
                </p>
                <div className="mt-6 flex items-center gap-3 flex-wrap">
                  <a href="#products" onClick={jumpTo("products")} className="inline-flex items-center gap-2 rounded-full bg-gradient-gold px-7 py-3 text-sm font-shop font-bold text-black shadow-gold hover:shadow-gold-lg transition-all">
                    <Sparkles className="h-4 w-4" />
                    גלי את הקולקציה
                  </a>
                  <a href="#categories" onClick={jumpTo("categories")} className="inline-flex items-center gap-2 rounded-full border border-gold/60 bg-black/50 backdrop-blur-sm px-7 py-3 text-sm font-shop font-bold text-gold hover:bg-gold/10 transition-all">
                    קטגוריות
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ============ DESKTOP HERO (editorial split: text | portrait video) ============ */}
        <div className="hidden md:block relative max-w-7xl mx-auto px-8 py-14 lg:py-20">
          <div className="grid grid-cols-12 gap-10 items-center">
            {/* Text column (left in RTL visual = order-2) */}
            <div className="col-span-7 order-2 text-right">
              <div className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-black/40 px-4 py-1.5 backdrop-blur-sm">
                <Crown className="h-3.5 w-3.5 text-gold" />
                <span className="text-[11px] tracking-[0.3em] uppercase text-gold font-shop font-semibold">
                  קולקציה חדשה
                </span>
              </div>
              <h2 className="font-shop mt-6 text-6xl lg:text-7xl font-extrabold text-warm-white leading-[1.05] tracking-tight">
                מטפחות
                <span className="block bg-gradient-gold bg-clip-text text-transparent">מעוצבות</span>
              </h2>
              <div className="mt-5 h-px w-24 bg-gradient-to-l from-gold to-transparent mr-0 ml-auto" />
              <p className="mt-5 text-2xl text-gold font-shop font-semibold tracking-wide">
                כי המטפחת שלך היא הכתר שלך
              </p>
              <p className="mt-4 text-base lg:text-lg text-warm-white/85 max-w-xl leading-relaxed mr-0 ml-auto">
                קולקציית פרימיום חדשה — תחרה, פייטים ועיטורי זהב בעבודת יד. אלגנטיות שמכתירה אותך.
              </p>
              <div className="mt-8 flex items-center gap-3 flex-wrap justify-end">
                <a href="#products" onClick={jumpTo("products")} className="inline-flex items-center gap-2 rounded-full bg-gradient-gold px-8 py-3.5 text-sm font-shop font-bold text-black shadow-gold hover:shadow-gold-lg transition-all">
                  <Sparkles className="h-4 w-4" />
                  גלי את הקולקציה
                </a>
                <a href="#categories" onClick={jumpTo("categories")} className="inline-flex items-center gap-2 rounded-full border border-gold/60 bg-black/40 backdrop-blur-sm px-8 py-3.5 text-sm font-shop font-bold text-gold hover:bg-gold/10 transition-all">
                  קטגוריות
                </a>
              </div>
            </div>

            {/* Video column (right in RTL = order-1) */}
            <div className="col-span-5 order-1">
              <div className="relative mx-auto w-full max-w-sm">
                {/* Decorative gold glow */}
                <div className="absolute -inset-4 rounded-[2rem] bg-gradient-gold opacity-30 blur-2xl" />
                <div className="relative overflow-hidden rounded-[1.5rem] ring-1 ring-gold/40 shadow-gold-lg" style={{ aspectRatio: "1080 / 1662" }}>
                  <img
                    src={heroPoster.url}
                    alt=""
                    aria-hidden="true"
                    decoding="async"
                    className="absolute left-0 w-full object-cover"
                    style={{ height: `${(1920 / 1662) * 100}%`, top: `${-(206 / 1662) * 100}%` }}
                  />
                  {isDesktop === true && (
                    <video
                      src={heroVideo.url}
                      poster={heroPoster.url}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="auto"
                      className="absolute left-0 w-full"
                      style={{ height: `${(1920 / 1662) * 100}%`, top: `${-(206 / 1662) * 100}%` }}
                    />
                  )}
                  <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold to-transparent" />
                </div>
              </div>
            </div>
          </div>
        </div>




        {/* Trust strip */}

        <div className="relative border-t border-gold/15 bg-black/60 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-3 px-4 py-5 text-center">
            {[
              { icon: Truck, label: "📦 משלוח חינם מעל 450 ₪" },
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

      <VirtualTryOnHeroBanner />

      <main className="max-w-7xl mx-auto px-4 py-12" dir="rtl">
        



        {/* Giving project on mobile: first thing above the scarves for sale */}
        <GivingBanner className="mb-10" />

        {/* Categories - Image Cards */}
        <div id="categories" className="mb-12 scroll-mt-28 md:scroll-mt-32">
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
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-5">
            {/* Everyday scarves → WhatsApp (first, full-width so no one misses it) */}
            <a
              href={DAILY_SCARVES_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="מטפחות יומיום עד 70 ₪, 2+1 מתנה — לצפייה בדגמים בוואטסאפ"
              className="group relative col-span-2 md:col-span-4 overflow-hidden rounded-2xl border border-gold/50 bg-gradient-to-br from-black via-navy to-black shadow-gold transition-all duration-500 hover:-translate-y-0.5 hover:shadow-gold-lg"
            >
              <div className="pointer-events-none absolute -top-16 -left-16 h-44 w-44 rounded-full bg-gold/15 blur-3xl" />
              <div className="pointer-events-none absolute top-2 right-2 h-3 w-3 border-t border-r border-gold/70 rounded-tr" />
              <div className="pointer-events-none absolute bottom-2 left-2 h-3 w-3 border-b border-l border-gold/70 rounded-bl" />
              <div className="relative flex items-center gap-4 md:gap-8 p-3 md:p-5">
                <div className="relative w-44 shrink-0 sm:w-56 md:w-72">
                  <div className="absolute -inset-1.5 rounded-2xl bg-gradient-to-b from-gold/75 via-gold/30 to-gold/75 opacity-90 blur-[1.5px]" />
                  <img
                    src={dailyScarvesModel.url}
                    alt="מטפחת יומיום"
                    loading="lazy"
                    className="relative aspect-[3/4] w-full rounded-2xl object-cover object-top shadow-gold ring-1 ring-gold/50"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col items-center gap-2 md:gap-3 text-center">
                  <span className="text-[10px] md:text-xs tracking-[0.15em] text-gold/80 font-shop font-semibold">קולקציית יומיום</span>
                  <h3 className="font-shop text-xl sm:text-2xl md:text-4xl font-extrabold leading-tight text-gradient-gold">
                    מחפשת מטפחות יומיומיות?
                  </h3>
                  <p className="font-shop-body text-sm sm:text-base md:text-xl text-warm-white/85">
                    יפות ונוחות לכל יום — עד 70 ₪ בלבד 💕
                  </p>
                  <span className="inline-flex items-center rounded-full border border-gold/60 bg-gold/10 px-4 py-1.5 md:px-6 md:py-2 font-shop text-base md:text-xl font-extrabold text-gold">
                    2+1 מתנה
                  </span>
                  <p className="font-shop-body text-[11px] sm:text-xs md:text-base text-warm-white/80">
                    קני 2 — ומקבלת מטפחת יום אחת <span className="font-bold text-gold">במתנה</span> 💛
                  </p>
                  <span className="inline-flex items-center gap-2 rounded-full bg-whatsapp px-4 py-2 md:px-7 md:py-2.5 text-xs md:text-base font-shop font-bold text-whatsapp-foreground shadow-lg shadow-whatsapp/30 ring-1 ring-gold/40 transition-transform duration-300 group-hover:scale-105">
                    לצפייה בדגמים בוואטסאפ
                  </span>
                </div>
              </div>
            </a>
            {staticCategories.map((c) => {
              const ov = categoryOverrides[c.key] || {};
              const label = ov.label || c.label;
              const subtitle = ov.subtitle || c.subtitle;
              const img = ov.image_url || c.img;
              const isActive = activeCat === c.key;
              return (
                <Link
                  key={c.key}
                  to={shopCategoryPath(c.key)}
                  aria-label={label}
                  className={`group relative block aspect-[3/5] overflow-hidden rounded-2xl transition-all duration-500 bg-black ${
                    isActive
                      ? "ring-2 ring-gold shadow-gold-lg -translate-y-0.5"
                      : "ring-1 ring-gold/30 hover:ring-gold/70 hover:-translate-y-0.5 hover:shadow-gold"
                  }`}
                >
                  {/* Image - contained to show full picture */}
                  <img
                    src={img}
                    alt={label}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-contain transition-transform duration-[1200ms] ease-out group-hover:scale-[1.06]"
                  />

                  {/* Subtle bottom-only gradient so label is readable but image stays visible */}
                  <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black via-black/70 to-transparent pointer-events-none" />

                  {/* Corner ornaments */}
                  <div className="pointer-events-none absolute top-2 right-2 h-3 w-3 border-t border-r border-gold/70 rounded-tr" />
                  <div className="pointer-events-none absolute top-2 left-2 h-3 w-3 border-t border-l border-gold/70 rounded-tl" />
                  <div className="pointer-events-none absolute bottom-2 right-2 h-3 w-3 border-b border-r border-gold/70 rounded-br" />
                  <div className="pointer-events-none absolute bottom-2 left-2 h-3 w-3 border-b border-l border-gold/70 rounded-bl" />

                  {/* Shine sweep on hover */}
                  <div className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12" />


                  {/* Label block */}
                  <div className="absolute bottom-0 left-0 right-0 p-2.5 md:p-3 text-center z-20">
                    <div className="mx-auto mb-1 h-px w-8 bg-gradient-to-r from-transparent via-gold to-transparent" />
                    <h3 className="font-shop text-sm md:text-lg font-bold text-transparent bg-clip-text bg-gradient-gold tracking-wide leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                      {label}
                    </h3>
                    <p className="mt-0.5 text-[8px] md:text-[10px] text-warm-white/85 tracking-[0.25em] uppercase font-shop">
                      {subtitle}
                    </p>
                    <div className={`mx-auto mt-1.5 h-[2px] rounded-full bg-gradient-gold transition-all duration-500 ${
                      isActive ? "w-14 opacity-100" : "w-6 opacity-60 group-hover:w-12 group-hover:opacity-100"
                    }`} />
                  </div>
                </Link>
              );
            })}
            </div>
          </div>


        {/* Gift Card Banner */}
        <Link
          to="/gift-card"
          className="group relative block mb-12 overflow-hidden rounded-3xl border border-gold/40 hover:shadow-gold-lg transition-all duration-500"
        >
          <img
            src={giftcardBg.url}
            alt="גיפט קארד מעוצב"
            loading="lazy"
            width={1280}
            height={768}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-black/70 via-black/30 to-transparent" />
          <div className="absolute -top-16 -left-16 h-48 w-48 rounded-full bg-gold/20 blur-3xl" />
          <div className="relative p-7 md:p-10 flex flex-col md:flex-row-reverse items-center md:justify-between gap-6 min-h-[220px] md:min-h-[280px]">
            <div className="flex flex-col items-center md:items-end text-center md:text-right gap-3 flex-1">
              <div className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-black/60 px-3 py-1 backdrop-blur-sm">
                <Gift className="h-3.5 w-3.5 text-gold" />
                <span className="text-[10px] tracking-[0.25em] uppercase text-gold font-shop font-semibold">
                  המתנה המושלמת
                </span>
              </div>
              <h3 className="font-shop text-2xl md:text-4xl font-extrabold text-warm-white leading-tight drop-shadow-lg">
                גיפט קארד מעוצב
                <span className="block text-gold mt-1">לכל אישה שאת אוהבת</span>
              </h3>
              <p className="text-sm md:text-base text-warm-white/85 leading-relaxed font-shop-body max-w-md">
                בחרי סכום, הוסיפי ברכה אישית — ושלחי במייל או בהדפסה.
              </p>
              <span className="mt-2 inline-flex items-center gap-2 rounded-full bg-gradient-gold px-6 py-2.5 text-sm font-shop font-bold text-black shadow-gold group-hover:shadow-gold-lg group-hover:scale-105 transition-all">
                <Gift className="h-4 w-4" />
                רכשי גיפט קארד
              </span>
            </div>

            {/* Mini gift card preview */}
            <div className="relative w-[240px] md:w-[300px] aspect-[1.6/1] shrink-0 rounded-2xl overflow-hidden border border-gold/60 shadow-gold-lg bg-[linear-gradient(135deg,#0a0a0a_0%,#1a1410_50%,#0a0a0a_100%)] rotate-[-4deg] group-hover:rotate-0 transition-transform duration-500">
              <div className="absolute -top-16 -right-16 h-40 w-40 rounded-full bg-gold/30 blur-3xl" />
              <div className="absolute -bottom-16 -left-16 h-40 w-40 rounded-full bg-gold/15 blur-3xl" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(212,175,55,0.20),transparent_60%)]" />
              <div className="relative h-full w-full p-3 md:p-4 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <img src={logoShop} alt="באמונה שלמה" className="h-7 md:h-9 w-auto object-contain drop-shadow-[0_2px_6px_rgba(212,175,55,0.5)]" />
                  <div className="text-right">
                    <div className="text-[7px] md:text-[8px] tracking-[0.3em] text-gold/80">GIFT CARD</div>
                    <div className="text-[7px] md:text-[8px] tracking-[0.2em] text-warm-white/50 mt-0.5">גיפטקארד מתנה</div>
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[7px] md:text-[8px] tracking-[0.4em] text-gold/70">ערך</div>
                  <div className="font-shop text-2xl md:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-gold leading-none">
                    ₪350
                  </div>
                  <div className="mx-auto mt-1 h-px w-14 bg-gradient-to-r from-transparent via-gold to-transparent" />
                </div>
                <div className="text-[8px] md:text-[9px] text-warm-white/70 text-right">
                  <span className="text-gold/70">לכבוד: </span>
                  <span className="text-warm-white">האהובה שלך</span>
                </div>
                {/* corners */}
                <div className="pointer-events-none absolute top-1 right-1 h-4 w-4 border-t border-r border-gold/60 rounded-tr-lg" />
                <div className="pointer-events-none absolute top-1 left-1 h-4 w-4 border-t border-l border-gold/60 rounded-tl-lg" />
                <div className="pointer-events-none absolute bottom-1 right-1 h-4 w-4 border-b border-r border-gold/60 rounded-br-lg" />
                <div className="pointer-events-none absolute bottom-1 left-1 h-4 w-4 border-b border-l border-gold/60 rounded-bl-lg" />
              </div>
            </div>
          </div>
        </Link>




        {/* Bestsellers gallery — populated automatically as stock decreases */}
        {(() => {
          const byId = new Map(products.map((p) => [p.node.id, p]));
          const items = bestsellerIds.map((id) => byId.get(id)).filter(Boolean) as ShopifyProduct[];
          if (items.length === 0) return null;
          return (
            <section className="mb-12">
              <div className="flex items-end justify-between mb-5">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Star className="h-5 w-5 text-gold fill-gold" />
                    <span className="text-[10px] tracking-[0.35em] text-gold/80 uppercase font-shop">Best Sellers</span>
                  </div>
                  <h2 className="font-shop text-2xl md:text-3xl font-bold text-gold">הנמכרות ביותר</h2>
                  <p className="text-xs md:text-sm text-warm-white/60 font-shop-body mt-1">
                    הדגמים שהכי אהובים אצל הלקוחות שלנו
                  </p>
                </div>
                <div className="hidden md:block h-px flex-1 mx-6 bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
              </div>
              <div className="flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory md:grid md:grid-cols-4 md:gap-5 md:overflow-visible">
                {items.map((p, i) => (
                  <div key={p.node.id} className="min-w-[70%] sm:min-w-[45%] md:min-w-0 snap-start relative">
                    <span className="absolute -top-2 -right-2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-gold text-black text-xs font-bold shadow-gold border border-black/20">
                      #{i + 1}
                    </span>
                    <ProductCard product={p} />
                  </div>
                ))}
              </div>
            </section>
          );
        })()}

        <ShopBenefits />

        {/* Toolbar */}
        <div id="products" className="scroll-mt-36 md:scroll-mt-32 flex flex-wrap items-center justify-between gap-3 mb-6 border-b border-gold/15 pb-4">
          <p className="text-sm text-warm-white/70 font-shop-body">
            {activeCat === "scarves" && <span className="ml-2 text-gold">כל המטפחות ·</span>}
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
              className="rounded-full border border-gold/30 bg-black/60 px-4 py-2 text-sm text-warm-white font-shop-body focus:outline-hidden focus:border-gold transition-colors"
            >
              <option value="featured">מומלצים</option>
              <option value="price-asc">מחיר: מהנמוך לגבוה</option>
              <option value="price-desc">מחיר: מהגבוה לנמוך</option>
              <option value="name">לפי שם</option>
            </select>
          </div>
        </div>

        {/* Products */}
        {loading ? (
          <div className="flex justify-center items-start pt-20 min-h-[70vh]">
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
        ) : (activeCat !== "all" && activeCat !== "new") || searchQ ? (
          // Filtered view — flat horizontal scroll
          <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory md:grid md:grid-cols-3 xl:grid-cols-4 md:gap-6 md:overflow-visible">
            {filtered.map((p) => (
              <div key={p.node.id} className="min-w-[72%] sm:min-w-[45%] md:min-w-0 snap-start">
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        ) : (
          // "All" view — accordion per category with horizontal gallery
          <div className="space-y-3">
            {staticCategories.map((c, idx) => {
              const ov = categoryOverrides[c.key] || {};
              const label = ov.label || c.label;
              const baseItems = products.filter((p) => matchesStaticCat(p, c));
              const items = activeCat === "new"
                ? baseItems.filter((p) => p.node.tags?.some((t) => ["new", "חדש"].includes(t)))
                : baseItems;
              if (items.length === 0) return null;
              return (
                <details
                  key={c.key}
                  open
                  className="group rounded-2xl border border-gold/25 bg-black/40 overflow-hidden transition-all open:border-gold/60 open:shadow-gold"
                >
                  <summary className="list-none cursor-pointer select-none flex items-center justify-between gap-3 px-4 md:px-5 py-3.5 hover:bg-gold/5 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-gold text-black text-xs font-black shadow-gold">
                        {items.length}
                      </span>
                      <h3 className="font-shop text-base md:text-xl font-bold text-transparent bg-clip-text bg-gradient-gold truncate">
                        {label}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2 text-gold shrink-0">
                      <span className="hidden sm:inline text-[11px] tracking-[0.2em] uppercase text-gold-light/90 font-bold group-open:text-gold">
                        גלי
                      </span>
                      <svg
                        className="h-5 w-5 transition-transform duration-300 group-open:rotate-180"
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M5 8l5 5 5-5" />
                      </svg>
                    </div>
                  </summary>
                  <div className="border-t border-gold/15 px-3 md:px-4 py-4">
                    <CarouselRow>
                      {items.map((p) => (
                        <div
                          key={p.node.id}
                          className="min-w-[68%] sm:min-w-[40%] md:min-w-[26%] lg:min-w-[22%] snap-start"
                        >
                          <ProductCard product={p} />
                        </div>
                      ))}
                    </CarouselRow>
                    <div className="mt-2 text-center">
                      <Link
                        to={shopCategoryPath(c.key)}
                        className="text-xs md:text-sm text-gold hover:underline font-shop-body"
                      >
                        הצג את כל {label} ←
                      </Link>
                    </div>
                  </div>
                </details>
              );
            })}
          </div>
        )}

        {/* Loyalty Club Banner */}
        <button
          onClick={() => window.dispatchEvent(new CustomEvent("open-newsletter-popup"))}
          className="group relative block w-full mt-16 overflow-hidden rounded-3xl border border-gold/40 hover:shadow-gold-lg transition-all duration-500 text-right"
        >
          <img
            src={loyaltyBg.url}
            alt="מועדון לקוחות"
            loading="lazy"
            width={1280}
            height={768}
            className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
          />
          {/* Mobile: strong full dark overlay for readability. Desktop: right-side gradient */}
          <div className="absolute inset-0 bg-black/70 md:bg-gradient-to-r md:from-black/70 md:via-black/30 md:to-transparent" />
          <div className="absolute -bottom-16 -right-16 h-48 w-48 rounded-full bg-gold/20 blur-3xl" />
          <div className="relative p-6 md:p-10 flex flex-col items-end md:items-start text-right md:text-left gap-3 min-h-[240px] md:min-h-[260px]" dir="rtl">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-black/60 px-3 py-1 backdrop-blur-sm">
              <Crown className="h-3.5 w-3.5 text-gold" />
              <span className="text-[10px] tracking-[0.25em] uppercase text-gold font-shop font-semibold">
                מועדון לקוחות VIP
              </span>
            </div>
            <h3 className="font-shop text-2xl md:text-4xl font-extrabold text-warm-white leading-tight drop-shadow-lg text-right">
              הצטרפי וקבלי
              <span className="block text-gold mt-1">10% הנחה על הזמנה ראשונה</span>
            </h3>
            <p className="text-sm md:text-base text-warm-white/85 leading-relaxed font-shop-body max-w-md text-right">
              מבצעים בלעדיים, גישה מוקדמת לקולקציות חדשות והפתעות לחברות המועדון בלבד.
            </p>
            <span className="mt-2 inline-flex items-center gap-2 rounded-full bg-gradient-gold px-6 py-2.5 text-sm font-shop font-bold text-black shadow-gold group-hover:shadow-gold-lg group-hover:scale-105 transition-all">
              <Heart className="h-4 w-4" />
              הצטרפי עכשיו — חינם
            </span>
          </div>
        </button>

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
                { n: "3-7", l: "ימי אספקה" },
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

      <Testimonials />

      <VideoGallery />

      <ShopFooter />



      {/* WhatsApp Floating Button */}
      <a
        href="https://wa.me/972539419361?text=%D7%94%D7%99%D7%99!%20%D7%A8%D7%90%D7%99%D7%AA%D7%99%20%D7%90%D7%AA%20%D7%94%D7%97%D7%A0%D7%95%D7%AA%20%D7%91%D7%90%D7%AA%D7%A8%20%D7%91%D7%90%D7%9E%D7%95%D7%A0%D7%94%20%D7%A9%D7%9C%D7%9E%D7%94%20%D7%95%D7%99%D7%A9%20%D7%9C%D7%99%20%D7%A9%D7%90%D7%9C%D7%94%20%F0%9F%98%8A"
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
      <PromoPopup />
      <VirtualTryOn />
    </div>
  );
};

export default Shop;
