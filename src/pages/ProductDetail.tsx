import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

import ShopFooter from "@/components/shop/ShopFooter";
import ShopHeader from "@/components/shop/ShopHeader";
import { isPromoEligible, getOriginalPrice, getEffectivePrice, isSaleItem, PROMO_PERCENT } from "@/lib/promo";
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
} from "lucide-react";

import { storefrontApiRequest, PRODUCT_BY_HANDLE_QUERY, STOREFRONT_PRODUCTS_QUERY, ShopifyProduct, getVariantImageIndex } from "@/lib/shopify";
import { ProductCard } from "@/components/shop/ProductCard";
import { useCartStore } from "@/stores/cartStore";
import { useWishlistStore } from "@/stores/wishlistStore";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { getPublicAppUrl } from "@/lib/share";

const ProductDetail = () => {
  const { handle } = useParams<{ handle: string }>();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [activeImg, setActiveImg] = useState(0);
  const [related, setRelated] = useState<ShopifyProduct[]>([]);

  const [lightboxOpen, setLightboxOpen] = useState(false);

  const addItem = useCartStore((s) => s.addItem);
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
        setProduct(p);
        if (p?.variants?.edges?.[0]) setSelectedVariantId(p.variants.edges[0].node.id);
        if (p) {
          document.title = `${p.title} | באמונה שלמה`;
          const desc = (p.description || "").slice(0, 155);
          let meta = document.querySelector('meta[name="description"]');
          if (!meta) {
            meta = document.createElement("meta");
            meta.setAttribute("name", "description");
            document.head.appendChild(meta);
          }
          meta.setAttribute("content", desc);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [handle]);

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

  // Sync main image to selected variant (by altText match or positional index)
  useEffect(() => {
    if (!product || !selectedVariantId) return;
    const idx = getVariantImageIndex(product, selectedVariantId);
    setActiveImg(idx);
  }, [selectedVariantId, product]);

  const nextImg = () => setActiveImg((i) => (i + 1) % Math.max(1, images.length));
  const prevImg = () =>
    setActiveImg((i) => (i - 1 + Math.max(1, images.length)) % Math.max(1, images.length));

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
    if (!variant || !product) return;
    const rawPrice = parseFloat(variant.price.amount);
    const effective = getEffectivePrice(rawPrice, product.productType);
    const ok = await addItem({
      product: { node: product },
      variantId: variant.id,
      variantTitle: variant.title,
      price: { ...variant.price, amount: effective.toString() },
      quantity: qty,
      selectedOptions: variant.selectedOptions || [],
    });
    if (ok) toast.success("נוסף לעגלה", { position: "top-center" });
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
          <div className="flex justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-gold" />
          </div>
        ) : !product ? (
          <div className="text-center py-20">המוצר לא נמצא</div>
        ) : (
          <>
            {/* Title above the image */}
            <div className="mb-5 text-right space-y-1.5">
              {product.productType && product.productType.length > 0 && (
                <p className="text-[11px] uppercase tracking-[0.25em] text-gold/80 font-shop font-semibold">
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
                          onClick={() => setActiveImg(i)}
                          className={cn(
                            "aspect-[3/4] w-full rounded-lg overflow-hidden border-2 transition-all shrink-0",
                            activeImg === i ? "border-gold shadow-gold" : "border-gold/20 opacity-70 hover:opacity-100"
                          )}
                        >
                          <img src={img.node.url} alt="" className="w-full h-full object-cover object-top bg-secondary/20" />
                        </button>

                      ))}
                    </div>
                  )}

                  <div className="relative flex-1 aspect-[4/5] overflow-hidden rounded-2xl border border-gold/20 bg-secondary/20 group">
                    {currentImg ? (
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
                            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
                          />
                        </button>

                        <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/60 backdrop-blur px-3 py-1 text-[10px] text-warm-white border border-gold/30 pointer-events-none">
                          <ZoomIn className="h-3 w-3 text-gold" /> לחצי להגדלה
                        </span>
                        {images.length > 1 && (
                          <>
                            <button
                              type="button"
                              onClick={prevImg}
                              aria-label="תמונה קודמת"
                              className="absolute top-1/2 -translate-y-1/2 right-3 h-10 w-10 rounded-full bg-black/60 backdrop-blur border border-gold/40 text-gold hover:bg-gold hover:text-black transition-all flex items-center justify-center"
                            >
                              <ArrowRight className="h-5 w-5" />
                            </button>
                            <button
                              type="button"
                              onClick={nextImg}
                              aria-label="תמונה הבאה"
                              className="absolute top-1/2 -translate-y-1/2 left-3 h-10 w-10 rounded-full bg-black/60 backdrop-blur border border-gold/40 text-gold hover:bg-gold hover:text-black transition-all flex items-center justify-center"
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
                    <div className="rounded-xl border border-gold/30 bg-black/40 px-3 py-2.5">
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

                {/* Mobile thumbnails below */}
                {images.length > 1 && (
                  <div className="grid grid-cols-5 gap-2 md:hidden">
                    {images.map((img: any, i: number) => (
                      <button
                        key={img.node.url}
                        onClick={() => setActiveImg(i)}
                        className={cn(
                          "aspect-square rounded-lg overflow-hidden border-2 transition-all",
                          activeImg === i ? "border-gold shadow-gold" : "border-gold/20 opacity-70 hover:opacity-100"
                        )}
                      >
                        <img src={img.node.url} alt="" className="w-full h-full object-contain object-top bg-secondary/20" />
                      </button>
                    ))}
                  </div>
                )}
              </div>


              {/* Info */}
              <div className="space-y-6 text-right">
                {/* Title is shown above the image; keep this block for spacing only */}

                <div className="flex items-center justify-between gap-3 border-y border-gold/20 py-4">
                  {(() => {
                    if (!variant) return <p />;
                    const admin = parseFloat(variant.price.amount);
                    const saleItem = isSaleItem(product.productType);
                    const sale = getEffectivePrice(admin, product.productType);
                    const original = saleItem ? admin : (isPromoEligible(product.productType) ? getOriginalPrice(admin) : null);
                    return (
                      <div className="flex items-baseline gap-2.5 flex-wrap">
                        <p className="font-shop text-3xl font-extrabold text-gold">
                          ₪{sale.toFixed(0)}
                        </p>
                        {original && original > sale && (
                          <>
                            <span className="text-lg text-warm-white/50 line-through font-shop">
                              ₪{original}
                            </span>
                            <span className="rounded-full bg-gradient-gold px-2 py-0.5 text-[10px] md:text-xs font-shop font-extrabold text-black shadow-gold">
                              -{PROMO_PERCENT}% השקה
                            </span>
                          </>
                        )}
                      </div>
                    );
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


                {product.variants.edges.length > 1 && (
                  <div className="space-y-2">
                    <label className="text-sm font-shop font-semibold text-warm-white">בחרי וריאציה:</label>
                    <div className="flex flex-wrap gap-2">
                      {product.variants.edges.map((v: any) => {
                        const color = v.node.selectedOptions?.find((o: any) => o.name === "צבע")?.value;
                        return (
                          <button
                            key={v.node.id}
                            onClick={() => setSelectedVariantId(v.node.id)}
                            disabled={!v.node.availableForSale}
                            className={cn(
                              "px-4 py-2 rounded-full text-sm font-shop font-semibold border transition-all flex items-center gap-2",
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
                )}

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
                  disabled={isLoading || !variant?.availableForSale}
                  size="lg"
                  className="w-full h-14 bg-gradient-gold text-black font-shop font-bold text-base shadow-gold hover:shadow-gold-lg"
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : !variant?.availableForSale ? (
                    "אזל מהמלאי"
                  ) : (
                    <>
                      <ShoppingBag className="w-5 h-5 ml-2" />
                      הוסיפי לעגלה
                    </>
                  )}
                </Button>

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
                    📦 משלוח עד הבית עם שליח HFD — חברת שליחויות מהירה ואמינה — לכל הארץ בעלות 35 ₪ · חינם בקנייה מעל 350 ₪ · זמני אספקה: עד 7 ימי עסקים.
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
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 md:gap-6">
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
        <div className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-gold/30 bg-black/95 backdrop-blur px-4 py-3 flex items-center gap-3" dir="rtl">
          <div className="flex-1 min-w-0">
            <p className="text-[11px] text-warm-white/70 truncate">{product.title}</p>
            {(() => {
              const admin = parseFloat(variant.price.amount);
              const saleItem = isSaleItem(product.productType);
              const sale = getEffectivePrice(admin, product.productType);
              const original = saleItem ? admin : (isPromoEligible(product.productType) ? getOriginalPrice(admin) : null);
              return (
                <div className="flex items-baseline gap-1.5">
                  <p className="font-shop text-lg font-extrabold text-gold leading-none">
                    ₪{sale.toFixed(0)}
                  </p>
                  {original && original > sale && (
                    <span className="text-xs text-warm-white/50 line-through">
                      ₪{original}
                    </span>
                  )}
                </div>
              );
            })()}
          </div>
          <Button
            onClick={handleAdd}
            disabled={isLoading || !variant?.availableForSale}
            className="h-12 px-5 bg-gradient-gold text-black font-shop font-bold shadow-gold"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : !variant?.availableForSale ? (
              "אזל מהמלאי"
            ) : (
              <>
                <ShoppingBag className="w-4 h-4 ml-2" />
                הוסיפי לעגלה
              </>
            )}
          </Button>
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
