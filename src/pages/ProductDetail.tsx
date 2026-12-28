import { cardPhotoUrl } from "@/lib/shopPhotoThumb";
import { useEffect, useMemo, useRef, useState } from "react";
import { metaTrack } from "@/lib/metaPixel";
import { Link, useNavigate, useParams, useSearchParams } from "@/lib/router-compat";
import { initialProductVariant } from "@/lib/shopColorCards";

import ShopFooter from "@/components/shop/ShopFooter";
import ShopHeader from "@/components/shop/ShopHeader";
import { getDisplayPrice } from "@/lib/promo";
import { prepareProductPurchase } from "@/lib/productPurchase";
import { PriceTag } from "@/components/shop/PriceTag";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  ArrowRight,
  ArrowLeft,
  Loader2,
  ShoppingBag,
  Heart,
  Share2,
  Truck,
  Crown,
  ShieldCheck,
  Plus,
  Minus,
  Star,
  ZoomIn,
  Zap,
} from "lucide-react";

import { storefrontApiRequest, PRODUCT_BY_HANDLE_QUERY, STOREFRONT_PRODUCTS_QUERY, ShopifyProduct, findVariantImageIndex } from "@/lib/shopify";
import { ProductCard } from "@/components/shop/ProductCard";
import { useCartStore } from "@/stores/cartStore";
import { useQuickPurchaseStore } from "@/stores/quickPurchaseStore";
import { useWishlistStore } from "@/stores/wishlistStore";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { getPublicAppUrl } from "@/lib/share";
import { givingLine, GIVING_PATH } from "@/lib/giving";

const ProductDetail = () => {
  const { handle } = useParams<{ handle: string }>();
  const [searchParams] = useSearchParams();
  const requestedVariantId = searchParams.get("variant");
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [activeImg, setActiveImg] = useState(0);
  const [related, setRelated] = useState<ShopifyProduct[]>([]);
  const navigate = useNavigate();

  const [lightboxOpen, setLightboxOpen] = useState(false);
  // True when the chosen color has no photo of its own — show a note instead of another color's photo.
  const [missingVariantImage, setMissingVariantImage] = useState(false);

  const [adding, setAdding] = useState(false);
  const soldOut = !product?.variants?.edges?.some((edge: { node: { availableForSale: boolean } }) => edge.node.availableForSale);
  const isLoading = useCartStore((s) => s.isLoading);
  const toggleWish = useWishlistStore((s) => s.toggle);
  const inWish = useWishlistStore((s) => (product ? s.ids.includes(product.id) : false));

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [handle]);

  useEffect(() => {
    if (!handle) return;
    (async () => {
      try {
        const data = await storefrontApiRequest(PRODUCT_BY_HANDLE_QUERY, { handle });
        const p = data?.data?.product;
        const initialId = p ? initialProductVariant(p, requestedVariantId) : null;
        firstVariantSync.current = initialId !== requestedVariantId || !requestedVariantId;
        setProduct(p);
        setSelectedVariantId(initialId);
      } finally {
        setLoading(false);
      }
    })();
  }, [handle, requestedVariantId]);

  const viewTracked = useRef<string | null>(null);
  useEffect(() => {
    if (!product || viewTracked.current === product.id) return;
    viewTracked.current = product.id;
    const raw = parseFloat(product.variants?.edges?.[0]?.node?.price?.amount ?? "0");
    metaTrack("ViewContent", {
      content_ids: [product.id],
      content_type: "product",
      content_name: product.title,
      value: getDisplayPrice(raw, product.productType).now,
      currency: "ILS",
    });
  }, [product]);

  // Fetch related products (same productType) + track recently viewed
  useEffect(() => {
    if (!product) return;
    try {
      const key = "recently_viewed_products";
      const list: string[] = JSON.parse(localStorage.getItem(key) || "[]");
      const next = [product.handle, ...list.filter((h) => h !== product.handle)].slice(0, 8);
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
    (async () => {
      try {
        const data = await storefrontApiRequest(STOREFRONT_PRODUCTS_QUERY, { first: 50 });
        const all: ShopifyProduct[] = data?.data?.products?.edges || [];
        const types: string[] = product.productType || [];
        const rel = all
          .filter((p) => p.node.id !== product.id)
          .filter((p) => {
            if (types.length === 0) return true;
            return p.node.productType?.some((t: string) => types.includes(t));
          })
          .slice(0, 4);
        setRelated(rel.length > 0 ? rel : all.filter((p) => p.node.id !== product.id).slice(0, 4));
      } catch {}
    })();
  }, [product]);

  const variant = product?.variants?.edges?.find(
    (v: any) => v.node.id === selectedVariantId
  )?.node;
  const images = product?.images?.edges || [];
  const currentImg = images[activeImg]?.node || images[0]?.node;

  // Sync main image to selected variant (by altText match or positional index).
  // On first load keep the main photo chosen in the admin (image 0).
  const firstVariantSync = useRef(true);
  useEffect(() => {
    if (!product || !selectedVariantId) return;
    if (firstVariantSync.current) {
      firstVariantSync.current = false;
      setActiveImg(0);
      setMissingVariantImage(false);
      return;
    }
    const idx = findVariantImageIndex(product, selectedVariantId);
    if (idx === null) {
      setMissingVariantImage(true);
    } else {
      setMissingVariantImage(false);
      setActiveImg(idx);
    }
  }, [selectedVariantId, product]);

  const showImg = (i: number) => {
    setMissingVariantImage(false);
    setActiveImg(i);
  };
  const nextImg = () => {
    setMissingVariantImage(false);
    setActiveImg((i) => (i + 1) % Math.max(1, images.length));
  };
  const prevImg = () => {
    setMissingVariantImage(false);
    setActiveImg((i) => (i - 1 + Math.max(1, images.length)) % Math.max(1, images.length));
  };
  const variantColorHex = variant?.selectedOptions?.find((o: any) => o.name === "צבע")?.value as string | undefined;
  const variantName = (variant?.title || "").trim();
  const missingPhotoWhatsappUrl = `https://wa.me/972539419361?text=${encodeURIComponent(
    `היי, אשמח לראות תמונה של ${product?.title?.trim() || "המטפחת"} בצבע ${variantName} 💕`
  )}`;

  // JSON-LD structured data for SEO / rich snippets
  const jsonLd = useMemo(() => {
    if (!product || !variant) return null;
    return {
      "@context": "https://schema.org/",
      "@type": "Product",
      name: product.title,
      description: product.description,
      image: images.map((i: any) => i.node.url),
      sku: variant.id,
      brand: { "@type": "Brand", name: "באמונה שלמה" },
      offers: {
        "@type": "Offer",
        priceCurrency: variant.price.currencyCode || "ILS",
        price: variant.price.amount,
        availability: variant.availableForSale
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
        url: typeof window !== "undefined" ? getPublicAppUrl(window.location.pathname + window.location.search) : "",
      },
    };
  }, [product, variant, images]);

  const handleAdd = async () => {
    if (!product || adding || isLoading) return;
    const item = prepareProductPurchase({ node: product }, selectedVariantId, qty);
    if (!item) {
      toast.error("בחרי צבע זמין וכמות שקיימת במלאי");
      return;
    }
    setAdding(true);
    try {
      if (await useCartStore.getState().addItem(item)) {
        toast.success("נוסף לעגלה", { description: `${product.title} · ${item.variantTitle}`, position: "top-center" });
      }
    } finally { setAdding(false); }
  };

  const handleQuickPurchase = () => {
    if (!product) return;
    const item = prepareProductPurchase({ node: product }, selectedVariantId, qty);
    if (!item) {
      toast.error("בחרי צבע זמין וכמות שקיימת במלאי");
      return;
    }
    useQuickPurchaseStore.getState().start(item);
    navigate("/checkout?quick=1");
  };

  const handleShare = async () => {
    const url = getPublicAppUrl(window.location.pathname + window.location.search);
    if (navigator.share) {
      try {
        await navigator.share({ title: product?.title, url });
      } catch {}
    } else {
      await navigator.clipboard.writeText(url);
      toast.success("הקישור הועתק", { position: "top-center" });
    }
  };

  const productImage = currentImg?.url || (images[0]?.node?.url as string | undefined);
  const productDesc = (product?.description || "").slice(0, 155);
  const hasMultipleVariants = (product?.variants?.edges?.length ?? 0) > 1;
  const variantPicker = hasMultipleVariants ? (
    <div className="space-y-2 text-right">
      <p className="text-sm font-shop font-semibold text-warm-white">בחרי וריאציה:</p>
      <div className="flex flex-wrap gap-2">
        {product.variants.edges.map((v: any) => {
          const color = v.node.selectedOptions?.find((o: any) => o.name === "צבע")?.value;
          return (
            <button
              key={v.node.id}
              type="button"
              onClick={() => setSelectedVariantId(v.node.id)}
              disabled={!v.node.availableForSale}
              aria-pressed={selectedVariantId === v.node.id}
              className={cn(
                "px-3 py-1.5 md:px-4 md:py-2 rounded-full text-xs md:text-sm font-shop font-semibold border transition-all flex items-center gap-2",
                selectedVariantId === v.node.id
                  ? "bg-gradient-gold text-black border-transparent shadow-gold"
                  : "border-gold/40 text-warm-white hover:border-gold",
                !v.node.availableForSale && "opacity-40 cursor-not-allowed line-through"
              )}
            >
              {color?.startsWith("#") && (
                <span
                  className="h-3 w-3 rounded-full border border-black/20 shrink-0"
                  style={{ backgroundColor: color }}
                />
              )}
              {v.node.title}
            </button>
          );
        })}
      </div>
    </div>
  ) : null;

  return (
    <div className="min-h-screen bg-background font-shop-body">
      <ShopHeader />
      <main className="max-w-6xl mx-auto px-4 py-8 pb-28 md:pb-8" dir="rtl">
        <div className="flex items-center justify-start mb-6">
          <Button asChild variant="ghost" className="gap-2">
            <Link to="/shop">
              <ArrowRight className="h-4 w-4" />
              חזרה לחנות
            </Link>
          </Button>
        </div>

        {loading ? (
          // Reserve page height while loading so the footer doesn't flash and jump
          <div className="flex justify-center items-start pt-20 min-h-[100vh]">
            <Loader2 className="h-10 w-10 animate-spin text-gold" />
          </div>
        ) : !product ? (
          <div className="text-center py-20">המוצר לא נמצא</div>
        ) : (
          <>
            {/* Title above the image */}
            <div className="mb-5 text-right space-y-1.5">
              {product.productType && product.productType.length > 0 && (
                <p className="text-[11px] uppercase tracking-[0.25em] text-gold-light font-shop font-semibold">
                  {product.productType.join(" · ")}
                </p>
              )}
              <h1 className="font-shop text-2xl md:text-4xl font-bold text-warm-white leading-tight">
                {product.title}
              </h1>
            </div>

            <div className="grid md:grid-cols-2 gap-10">
              {/* Gallery */}
              <div className="space-y-3">
                <div className="flex gap-3">
                  {/* Vertical thumbnails on desktop (right side in RTL) */}
                  {images.length > 1 && (
                    <div className="hidden md:flex flex-col gap-2 w-28 lg:w-32 shrink-0 max-h-[600px] overflow-y-auto pl-1">
                      {images.map((img: any, i: number) => (
                        <button
                          key={img.node.url}
                          onClick={() => showImg(i)}
                          className={cn(
                            "aspect-[3/4] w-full rounded-lg overflow-hidden border-2 transition-all shrink-0",
                            activeImg === i && !missingVariantImage ? "border-gold shadow-gold" : "border-gold/20 opacity-70 hover:opacity-100"
                          )}
                        >
                          <img src={cardPhotoUrl(img.node)} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover object-top bg-secondary/20" />
                        </button>

                      ))}
                    </div>
                  )}

                  <div className="relative flex-1 aspect-[4/5] overflow-hidden rounded-2xl border border-gold/20 bg-secondary/20 group">
                    {missingVariantImage ? (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-4 px-6 text-center bg-black/60">
                        {variantColorHex?.startsWith("#") && (
                          <span
                            className="h-16 w-16 rounded-full border-2 border-gold shadow-gold"
                            style={{ backgroundColor: variantColorHex }}
                            aria-hidden="true"
                          />
                        )}
                        <p className="font-shop text-lg md:text-xl font-bold text-warm-white">
                          עדיין אין תמונה לצבע {variantName ? `"${variantName}"` : "הזה"}
                        </p>
                        <p className="text-sm text-warm-white/70 max-w-xs">
                          {variant?.availableForSale ? "הצבע זמין להזמנה. " : ""}רוצה לראות אותו? נשלח לך תמונה בוואטסאפ
                        </p>
                        <a
                          href={missingPhotoWhatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-full bg-whatsapp px-6 py-2.5 text-sm font-shop font-bold text-whatsapp-foreground shadow-lg shadow-whatsapp/30 transition-transform hover:scale-105"
                        >
                          לבקש תמונה בוואטסאפ
                        </a>
                        {images.length > 0 && (
                          <button
                            type="button"
                            onClick={() => showImg(0)}
                            className="text-xs text-gold underline underline-offset-4 hover:text-gold/80"
                          >
                            לצפייה בתמונות הדגם בצבעים אחרים
                          </button>
                        )}
                      </div>
                    ) : currentImg ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setLightboxOpen(true)}
                          className="w-full h-full block cursor-zoom-in"
                          aria-label="הגדלת תמונה"
                        >
                          <img
                            src={currentImg.url}
                            alt={currentImg.altText || product.title}
                            fetchPriority="high"
                            className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.02]"
                          />
                        </button>

                        <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/60 backdrop-blur-sm px-3 py-1 text-[10px] text-warm-white border border-gold/30 pointer-events-none">
                          <ZoomIn className="h-3 w-3 text-gold" /> לחצי להגדלה
                        </span>
                        {images.length > 1 && (
                          <>
                            <span className="absolute bottom-3 left-3 rounded-full bg-black/60 backdrop-blur-sm px-3 py-1 text-[11px] font-shop font-semibold text-warm-white border border-gold/30 pointer-events-none">
                              {activeImg + 1} / {images.length}
                            </span>
                            <button
                              type="button"
                              onClick={prevImg}
                              aria-label="תמונה קודמת"
                              className="absolute top-1/2 -translate-y-1/2 right-3 h-10 w-10 rounded-full bg-black/60 backdrop-blur-sm border border-gold/40 text-gold hover:bg-gold hover:text-black transition-all flex items-center justify-center"
                            >
                              <ArrowRight className="h-5 w-5" />
                            </button>
                            <button
                              type="button"
                              onClick={nextImg}
                              aria-label="תמונה הבאה"
                              className="absolute top-1/2 -translate-y-1/2 left-3 h-10 w-10 rounded-full bg-black/60 backdrop-blur-sm border border-gold/40 text-gold hover:bg-gold hover:text-black transition-all flex items-center justify-center"
                            >
                              <ArrowLeft className="h-5 w-5" />
                            </button>
                          </>
                        )}
                      </>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ShoppingBag className="h-20 w-20 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                </div>
                {/* Mobile variant picker right under the image so the customer sees the image change */}
                {variantPicker && <div className="md:hidden pt-1">{variantPicker}</div>}

                {/* Color swatches — right under the image so the customer notices the image changing */}
                {(() => {
                  const colorOpts: string[] = [];
                  const seen = new Set<string>();
                  product.variants.edges.forEach((v: any) => {
                    v.node.selectedOptions?.forEach((o: any) => {
                      if (o.name === "צבע" && o.value?.startsWith("#")) {
                        if (!seen.has(o.value)) {
                          seen.add(o.value);
                          colorOpts.push(o.value);
                        }
                      }
                    });
                  });
                  if (colorOpts.length === 0) return null;
                  const activeColor = product.variants.edges.find((v: any) => v.node.id === selectedVariantId)
                    ?.node.selectedOptions?.find((o: any) => o.name === "צבע")?.value;
                  return (
                    <div className={cn("rounded-xl border border-gold/30 bg-black/40 px-3 py-2.5", hasMultipleVariants && "hidden md:block")}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-shop font-semibold text-gold/90 uppercase tracking-wider">
                          בחרי צבע · התמונה מתחלפת
                        </span>
                        <div className="flex flex-wrap gap-1.5 flex-row-reverse">
                          {colorOpts.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => {
                                const target = product.variants.edges.find((v: any) =>
                                  v.node.selectedOptions?.some((o: any) => o.name === "צבע" && o.value === c)
                                );
                                if (target) setSelectedVariantId(target.node.id);
                              }}
                              className={cn(
                                "h-7 w-7 rounded-full border-2 transition-all hover:scale-110",
                                activeColor === c ? "border-gold shadow-gold scale-110" : "border-white/25"
                              )}
                              style={{ backgroundColor: c }}
                              title={c}
                              aria-label={`צבע ${c}`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })()}

              </div>


              {/* Info */}
              <div className="space-y-6 text-right">
                {/* Title is shown above the image; keep this block for spacing only */}

                <div className="flex items-center justify-between gap-3 border-y border-gold/20 py-4">
                  {(() => {
                    if (!variant) return <p />;
                    return <PriceTag adminPrice={parseFloat(variant.price.amount)} productType={product.productType} size="lg" />;
            })()}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleWish(product.id)}
                      aria-label="מועדפים"
                      className={cn(
                        "h-10 w-10 rounded-full border flex items-center justify-center transition-all",
                        inWish
                          ? "bg-gold text-black border-gold shadow-gold"
                          : "border-gold/40 text-gold hover:bg-gold/10"
                      )}
                    >
                      <Heart className={cn("h-5 w-5", inWish && "fill-current")} />
                    </button>
                    <button
                      onClick={handleShare}
                      aria-label="שיתוף"
                      className="h-10 w-10 rounded-full border border-gold/40 text-gold flex items-center justify-center hover:bg-gold/10 transition-all"
                    >
                      <Share2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <p className="text-warm-white/80 whitespace-pre-line leading-relaxed">{product.description}</p>

                {variantPicker && <div className="hidden md:block">{variantPicker}</div>}

                {/* Quantity */}
                <div className="flex items-center gap-3">
                  <label className="text-sm font-shop font-semibold text-warm-white">כמות:</label>
                  <div className="inline-flex items-center rounded-full border border-gold/40 bg-black/40">
                    <button
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="h-10 w-10 flex items-center justify-center text-gold hover:bg-gold/10 rounded-full"
                      aria-label="פחות"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-10 text-center text-warm-white font-shop font-bold">{qty}</span>
                    <button
                      onClick={() => setQty((q) => q + 1)}
                      className="h-10 w-10 flex items-center justify-center text-gold hover:bg-gold/10 rounded-full"
                      aria-label="עוד"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <Button
                  onClick={handleAdd}
                  disabled={isLoading || adding || soldOut}
                  size="lg"
                  className="w-full h-14 bg-gradient-gold text-black font-shop font-bold text-base shadow-gold hover:shadow-gold-lg"
                >
                  {isLoading || adding ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : soldOut ? (
                    "אזל מהמלאי"
                  ) : (
                    <>
                      <ShoppingBag className="w-5 h-5 ml-2" />
                      הוסיפי לעגלה
                    </>
                  )}
                </Button>

                <Button type="button" onClick={handleQuickPurchase} disabled={isLoading || soldOut}
                  size="lg" variant="outline" className="w-full h-12 border-gold/50 text-gold font-shop font-bold">
                  <Zap className="h-5 w-5" /> רכישה מהירה
                </Button>

                <Link
                  to={GIVING_PATH}
                  className="group relative block overflow-hidden rounded-2xl border-2 border-gold/60 bg-gradient-to-l from-gold/20 via-black to-gold/10 p-4 text-right shadow-gold transition-all hover:border-gold hover:shadow-gold-lg"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-gold text-black shadow-gold">
                      <Crown className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-shop text-base font-extrabold leading-snug text-gold md:text-lg">
                        מיזם החסד ״הכתר שלך – השמחה שלה״
                      </p>
                      <p className="mt-1 font-shop-body text-sm font-semibold leading-snug text-warm-white">
                        {givingLine()} — על חשבוננו
                      </p>
                      <span className="mt-2 inline-flex items-center gap-1 text-xs font-shop font-bold text-gold-light group-hover:underline">
                        לפרטים על המיזם
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>

                {/* Trust */}
                <div className="grid grid-cols-3 gap-2 pt-4">
                  {[
                    { icon: Truck, label: "📦 משלוחים לכל הארץ" },
                    { icon: Crown, label: "איכות פרימיום" },
                    { icon: ShieldCheck, label: "תשלום מאובטח" },
                  ].map(({ icon: Icon, label }) => (
                    <div
                      key={label}
                      className="rounded-xl border border-gold/20 bg-black/40 p-3 text-center"
                    >
                      <Icon className="h-5 w-5 text-gold mx-auto mb-1" />
                      <p className="text-[10px] text-warm-white/75 leading-tight">{label}</p>
                    </div>
                  ))}
              </div>
            </div>
            </div>

            {/* FAQ / Details */}
            <section className="mt-16 max-w-3xl mx-auto">
              <h2 className="font-shop text-2xl font-bold text-gold mb-4 text-right">פרטים ושאלות נפוצות</h2>
              <Accordion type="single" collapsible className="space-y-2">
                <AccordionItem value="fabric" className="border border-gold/20 rounded-xl px-4 bg-black/40">
                  <AccordionTrigger className="text-warm-white hover:text-gold font-shop">
                    בד ואיכות
                  </AccordionTrigger>
                  <AccordionContent className="text-warm-white/80 leading-relaxed">
                    המטפחות שלנו עשויות מבדים נבחרים באיכות פרימיום - נעימים למגע, יציבים ומחזיקים את צורתם לאורך זמן.
                    כל פריט עובר בקרת איכות לפני המשלוח.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="wash" className="border border-gold/20 rounded-xl px-4 bg-black/40">
                  <AccordionTrigger className="text-warm-white hover:text-gold font-shop">
                    הוראות כביסה וטיפול
                  </AccordionTrigger>
                  <AccordionContent className="text-warm-white/80 leading-relaxed">
                    מומלץ לכבס ידנית או במכונה בתוכנית עדינה עד 30°C, ללא מלבין. לתלות לייבוש בצל. מטפחות עם
                    עיטורים או פייטים - כביסה ידנית בלבד.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="shipping" className="border border-gold/20 rounded-xl px-4 bg-black/40">
                  <AccordionTrigger className="text-warm-white hover:text-gold font-shop">
                    משלוח וזמני אספקה
                  </AccordionTrigger>
                  <AccordionContent className="text-warm-white/80 leading-relaxed">
                    📦 משלוח עד הבית עם שליח HFD — חברת שליחויות מהירה ואמינה — לכל הארץ בעלות 35 ₪ · חינם בקנייה מעל 450 ₪ · זמני אספקה: עד 7 ימי עסקים.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </section>

            {/* Reviews (empty state - no fake reviews) */}
            <section className="mt-12 max-w-3xl mx-auto">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-shop text-2xl font-bold text-gold">ביקורות לקוחות</h2>
                <div className="flex items-center gap-1" aria-label="ביקורות">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Star key={i} className="h-4 w-4 text-gold/30" />
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-dashed border-gold/30 bg-black/30 p-8 text-center">
                <Star className="h-10 w-10 text-gold/40 mx-auto mb-3" />
                <p className="text-warm-white/80 font-shop">אין עדיין ביקורות למוצר זה</p>
                <p className="text-sm text-warm-white/60 mt-1">
                  קיבלת את המטפחת? נשמח לשמוע ממך ב-WhatsApp או באינסטגרם.
                </p>
              </div>
            </section>

            {/* Related products */}
            {related.length > 0 && (
              <section className="mt-16">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-shop text-2xl md:text-3xl font-bold text-gold text-right">
                    אולי יעניין אותך גם
                  </h2>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
                  {related.map((p) => (
                    <ProductCard key={p.node.id} product={p} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {/* Sticky mobile add-to-cart bar */}
      {product && variant && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-gold/30 bg-background/95 backdrop-blur-sm px-3 py-3 grid grid-cols-[1fr_1fr_auto] gap-2" dir="rtl">
          <div className="col-span-3 flex justify-between items-center gap-2 min-w-0">
            <p className="text-[11px] text-warm-white/70 truncate">{product.title}</p>
            {(() => {
              return <PriceTag adminPrice={parseFloat(variant.price.amount)} productType={product.productType} size="lg" />;
            })()}
          </div>
          <Button
            onClick={handleAdd}
            disabled={isLoading || adding || soldOut}
            className="h-12 px-2 text-xs sm:text-sm bg-gradient-gold text-primary-foreground font-shop font-bold shadow-gold"
          >
            {isLoading || adding ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : soldOut ? (
              "אזל מהמלאי"
            ) : (
              <>
                <ShoppingBag className="w-4 h-4 ml-1 shrink-0" />
                הוסיפי לעגלה
              </>
            )}
          </Button>
          <Button type="button" variant="outline" onClick={handleQuickPurchase} disabled={isLoading || soldOut}
            className="h-12 px-2 text-xs sm:text-sm border-gold/50 text-gold font-shop font-bold">
            <Zap className="h-4 w-4 shrink-0" /> רכישה מהירה
          </Button>
          <div data-product-whatsapp-mobile-slot className="flex items-center" />
        </div>
      )}


      {/* Lightbox / Zoom */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-5xl p-0 bg-black border-gold/30">
          <DialogTitle className="sr-only">{currentImg?.altText || product?.title || "תצוגת תמונה"}</DialogTitle>
          <DialogDescription className="sr-only">תצוגה מוגדלת של תמונת המוצר</DialogDescription>
          {currentImg && (
            <div className="relative">
              <img
                src={currentImg.url}
                alt={currentImg.altText || product?.title || ""}
                className="w-full h-auto max-h-[85vh] object-contain"
              />
              {images.length > 1 && (
                <>
                  <button
                    onClick={prevImg}
                    aria-label="תמונה קודמת"
                    className="absolute top-1/2 -translate-y-1/2 right-3 h-12 w-12 rounded-full bg-black/70 border border-gold/40 text-gold hover:bg-gold hover:text-black transition-all flex items-center justify-center"
                  >
                    <ArrowRight className="h-6 w-6" />
                  </button>
                  <button
                    onClick={nextImg}
                    aria-label="תמונה הבאה"
                    className="absolute top-1/2 -translate-y-1/2 left-3 h-12 w-12 rounded-full bg-black/70 border border-gold/40 text-gold hover:bg-gold hover:text-black transition-all flex items-center justify-center"
                  >
                    <ArrowLeft className="h-6 w-6" />
                  </button>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* JSON-LD for SEO rich snippets */}
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}

      <ShopFooter />
    </div>
  );
};

export default ProductDetail;
