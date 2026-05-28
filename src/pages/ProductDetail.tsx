import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

import ShopFooter from "@/components/shop/ShopFooter";
import ShopHeader from "@/components/shop/ShopHeader";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
  ArrowRight,
  ArrowLeft,
  Loader2,
  ShoppingBag,
  Heart,
  Share2,
  Truck,
  RotateCcw,
  ShieldCheck,
  Plus,
  Minus,
  Star,
  ZoomIn,
} from "lucide-react";

import { storefrontApiRequest, PRODUCT_BY_HANDLE_QUERY } from "@/lib/shopify";
import { useCartStore } from "@/stores/cartStore";
import { useWishlistStore } from "@/stores/wishlistStore";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const ProductDetail = () => {
  const { handle } = useParams<{ handle: string }>();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [activeImg, setActiveImg] = useState(0);

  const [lightboxOpen, setLightboxOpen] = useState(false);

  const addItem = useCartStore((s) => s.addItem);
  const isLoading = useCartStore((s) => s.isLoading);
  const toggleWish = useWishlistStore((s) => s.toggle);
  const inWish = useWishlistStore((s) => (product ? s.ids.includes(product.id) : false));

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

  const variant = product?.variants?.edges?.find(
    (v: any) => v.node.id === selectedVariantId
  )?.node;
  const images = product?.images?.edges || [];
  const currentImg = images[activeImg]?.node || images[0]?.node;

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
        url: typeof window !== "undefined" ? window.location.href : "",
      },
    };
  }, [product, variant, images]);

  const handleAdd = async () => {
    if (!variant || !product) return;
    await addItem({
      product: { node: product },
      variantId: variant.id,
      variantTitle: variant.title,
      price: variant.price,
      quantity: qty,
      selectedOptions: variant.selectedOptions || [],
    });
    toast.success("נוסף לעגלה", { position: "top-center" });
  };

  const handleShare = async () => {
    const url = window.location.href;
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
      <main className="max-w-6xl mx-auto px-4 py-8" dir="rtl">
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
            <div className="grid md:grid-cols-2 gap-10">
              {/* Gallery */}
              <div className="space-y-3">
                <div className="relative aspect-square overflow-hidden rounded-2xl border border-gold/20 bg-secondary/20 group">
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
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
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
                {images.length > 1 && (
                  <div className="grid grid-cols-5 gap-2">
                    {images.map((img: any, i: number) => (
                      <button
                        key={img.node.url}
                        onClick={() => setActiveImg(i)}
                        className={cn(
                          "aspect-square rounded-lg overflow-hidden border-2 transition-all",
                          activeImg === i ? "border-gold shadow-gold" : "border-gold/20 opacity-70 hover:opacity-100"
                        )}
                      >
                        <img src={img.node.url} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="space-y-6 text-right">
                {product.productType && (
                  <p className="text-[11px] uppercase tracking-[0.25em] text-gold/80 font-shop font-semibold">
                    {product.productType}
                  </p>
                )}
                <h1 className="font-shop text-3xl md:text-4xl font-bold text-warm-white leading-tight">
                  {product.title}
                </h1>

                <div className="flex items-center justify-between gap-3 border-y border-gold/20 py-4">
                  <p className="font-shop text-3xl font-extrabold text-gold">
                    {variant ? `₪${parseFloat(variant.price.amount).toFixed(2)}` : ""}
                  </p>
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
                      {product.variants.edges.map((v: any) => (
                        <button
                          key={v.node.id}
                          onClick={() => setSelectedVariantId(v.node.id)}
                          disabled={!v.node.availableForSale}
                          className={cn(
                            "px-4 py-2 rounded-full text-sm font-shop font-semibold border transition-all",
                            selectedVariantId === v.node.id
                              ? "bg-gradient-gold text-black border-transparent shadow-gold"
                              : "border-gold/40 text-warm-white hover:border-gold",
                            !v.node.availableForSale && "opacity-40 cursor-not-allowed line-through"
                          )}
                        >
                          {v.node.title}
                        </button>
                      ))}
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
                    { icon: Truck, label: "משלוח חינם מעל ₪200" },
                    { icon: RotateCcw, label: "החזרה 14 יום" },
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
          </>
        )}
      </main>
      <ShopFooter />
    </div>
  );
};

export default ProductDetail;
