import { useEffect, useRef, useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { Link } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { Loader2, ShoppingBag, ShoppingCart, Plus, Heart, Eye } from "lucide-react";
import { useCartStore } from "@/stores/cartStore";
import { useWishlistStore } from "@/stores/wishlistStore";
import { ShopifyProduct } from "@/lib/shopify";
import { ProductPurchaseDialog } from "./ProductPurchaseDialog";
import { PriceTag } from "./PriceTag";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { colorCardDetails, mobileCardVariant } from "@/lib/shopColorCards";
import { cardPhotoUrl } from "@/lib/shopPhotoThumb";
import { prepareCardPurchase } from "@/lib/productPurchase";

function getVariantColors(product: ShopifyProduct) {
  const colors: string[] = [];
  const seen = new Set<string>();
  product.node.variants.edges.forEach((v) => {
    v.node.selectedOptions?.forEach((o) => {
      if (o.name === "צבע" && o.value?.startsWith("#")) {
        if (!seen.has(o.value)) {
          seen.add(o.value);
          colors.push(o.value);
        }
      }
    });
  });
  return colors;
}

export const ProductCard = ({ product, variantId }: { product: ShopifyProduct; variantId?: string }) => {
  if (variantId || product.node.variants.edges.length === 0) return <ProductCardContent product={product} variantId={variantId} />;
  const mobileVariant = mobileCardVariant(product);
  return <>
    <div className="contents md:hidden"><ProductCardContent product={product} variantId={mobileVariant?.id} /></div>
    <div className="hidden md:contents"><ProductCardContent product={product} /></div>
  </>;
};

const ProductCardContent = ({ product, variantId }: { product: ShopifyProduct; variantId?: string }) => {
  const [purchaseMode, setPurchaseMode] = useState<"cart" | null>(null);
  const [adding, setAdding] = useState(false);
  const isLoading = useCartStore((s) => s.isLoading);
  const toggleWish = useWishlistStore((s) => s.toggle);
  // The saved favourites live on this device, so they show only once the page is live
  const hydrated = useHydrated();
  const inWish = useWishlistStore((s) => s.ids.includes(product.node.id)) && hydrated;

  const node = product.node;
  const details = colorCardDetails(product, variantId);
  const image = details.image;
  // A color card must never switch to another color on hover or touch.
  const image2 = variantId ? undefined : node.images.edges[1]?.node;
  // Only mark the whole product as sold out when EVERY variant is unavailable.
  const soldOut = details.variant ? !details.variant.availableForSale : node.variants.edges.length > 0
    && node.variants.edges.every((v) => !v.node.availableForSale);
  const isNew = node.tags?.includes("new") || node.tags?.includes("חדש");

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (adding || isLoading || soldOut) return;
    if (window.matchMedia("(max-width: 767px)").matches) {
      const item = prepareCardPurchase(product, variantId);
      if (item) {
        setAdding(true);
        try {
          if (await useCartStore.getState().addItem(item)) {
            toast.success("נוסף לעגלה", { description: `${node.title} · ${item.variantTitle}`, position: "top-center" });
          }
        } finally { setAdding(false); }
        return;
      }
      toast.error("אין צבע זמין להוספה לעגלה");
      return;
    }
    setPurchaseMode("cart");
  };

  const handleWish = (e: React.MouseEvent) => {
    e.preventDefault();
    toggleWish(node.id);
    toast.success(inWish ? "הוסר מהמועדפים" : "נוסף למועדפים", { position: "top-center" });
  };

  const cardRef = useRef<HTMLAnchorElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    // Enable auto-hover on touch devices when the card is centered in viewport
    if (typeof window === "undefined") return;
    const isTouch = window.matchMedia("(hover: none)").matches;
    if (!isTouch || !cardRef.current) return;
    const el = cardRef.current;
    const observer = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { rootMargin: "-40% 0px -40% 0px", threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <>
    <Link
      ref={cardRef}
      to={details.href}
      aria-label={details.title}
      style={{ perspective: "1000px" }}
      className={cn(
        "group relative block overflow-visible rounded-2xl border border-gold/15 bg-gradient-to-b from-card to-black/60 transition-all duration-500 hover:border-gold/60 hover:shadow-gold-lg hover:-translate-y-2 hover:z-20",
        active && "border-gold/60 shadow-gold-lg -translate-y-2 z-20"
      )}
    >
      {/* Image */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-t-2xl bg-secondary/30 md:aspect-[3/5.6]">
        {image ? (
          <>
            <img
              src={cardPhotoUrl(image)}
              alt={details.variant ? details.title : image.altText || node.title}
              loading="lazy"
              decoding="async"
              style={{ transformOrigin: "center top" }}
              className={cn(
                "absolute inset-x-0 top-0 h-[92%] w-full object-contain object-top transition-all duration-500 ease-out will-change-transform pt-2",
                image2
                  ? "group-hover:opacity-0 group-hover:scale-105 group-hover:drop-shadow-[0_25px_35px_rgba(212,175,55,0.45)]"
                  : "group-hover:scale-105 group-hover:drop-shadow-[0_25px_35px_rgba(212,175,55,0.45)]",
                active && (image2
                  ? "opacity-0 scale-105 drop-shadow-[0_25px_35px_rgba(212,175,55,0.45)]"
                  : "scale-105 drop-shadow-[0_25px_35px_rgba(212,175,55,0.45)]")
              )}
            />
            {image2 && (
              <img
                src={cardPhotoUrl(image2)}
                alt={image2.altText || node.title}
                loading="lazy"
                decoding="async"
                style={{ transformOrigin: "center top" }}
                className={cn(
                  "absolute inset-x-0 top-0 h-[92%] w-full object-contain object-top opacity-0 transition-all duration-500 ease-out will-change-transform pt-2 group-hover:opacity-100 group-hover:scale-105 group-hover:drop-shadow-[0_25px_35px_rgba(212,175,55,0.45)]",
                  active && "opacity-100 scale-105 drop-shadow-[0_25px_35px_rgba(212,175,55,0.45)]"
                )}
              />
            )}

          </>

        ) : (
          <div className="flex h-full w-full flex-col gap-2 items-center justify-center text-muted-foreground">
            <ShoppingBag className="h-12 w-12" />
            {variantId && <span className="text-xs text-center px-2">עדיין אין תמונה לצבע הזה</span>}
          </div>
        )}

        {/* Gradient overlay */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60" />

        {/* Top badges */}
        <div className="absolute right-2 top-2 sm:right-3 sm:top-3 flex flex-col gap-2 z-10">
          {isNew && (
            <span className="rounded-full bg-gradient-to-l from-gold-bright to-gold px-2 py-0.5 sm:px-3 sm:py-1 text-[10px] font-bold uppercase tracking-wider text-black shadow-gold">
              חדש
            </span>
          )}
          {soldOut && (
            <span className="rounded-full bg-black/80 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-gold border border-gold/40">
              אזל
            </span>
          )}
        </div>

        {/* Wishlist */}
        <button
          onClick={handleWish}
          aria-label="הוסף למועדפים"
          className={cn(
            "absolute left-2 top-2 sm:left-3 sm:top-3 z-10 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border backdrop-blur-md transition-all hover:scale-110",
            inWish
              ? "border-gold bg-gold text-black shadow-gold"
              : "border-gold/40 bg-black/60 text-gold hover:border-gold"
          )}
        >
          <Heart className={cn("h-4 w-4", inWish && "fill-current")} />
        </button>

        {/* Always-visible action bar */}
        <div className="absolute inset-x-2 bottom-2 sm:inset-x-3 sm:bottom-3 z-10 flex gap-2">
          <Button
            onClick={handleAdd}
            disabled={isLoading || adding || soldOut}
            aria-label={soldOut ? "אזל" : "הוסיפי לעגלה"}
            size="sm"
            className="h-14 w-16 flex-col gap-1 shrink-0 p-0 md:h-9 md:w-auto md:flex-row md:gap-2 md:flex-1 md:min-w-0 md:px-3 md:text-sm bg-gradient-gold text-black font-bold shadow-gold hover:shadow-gold-lg"
          >
            {isLoading || adding ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <span className="relative flex h-6 items-start gap-0.5 md:hidden" aria-hidden="true">
                  <ShoppingCart className="size-6!" />
                  {!soldOut && <Plus className="size-3! stroke-[3]" />}
                </span>
                <span className="text-[10px] leading-none md:hidden">{soldOut ? "אזל" : "הוספה לסל"}</span>
                <ShoppingBag className="hidden md:block h-4 w-4 ml-1 shrink-0" />
                <span className="hidden md:inline">{soldOut ? "אזל" : "הוסיפי לעגלה"}</span>
              </>
            )}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="hidden sm:inline-flex h-9 w-9 p-0 border-gold/60 bg-black/70 text-gold backdrop-blur-sm"
            aria-label="צפי במוצר"
          >
            <Eye className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Info */}
      <div className="p-2.5 sm:p-4 text-right space-y-1.5">
        <h3 className="font-shop font-semibold text-sm sm:text-base whitespace-normal break-words leading-snug text-warm-white group-hover:text-gold transition-colors">
          {details.title}
        </h3>
        <div className="flex flex-wrap-reverse items-center justify-between gap-x-2 gap-y-1 pt-1">
          <PriceTag
            adminPrice={parseFloat(node.priceRange.minVariantPrice.amount)}
            productType={node.productType}
          />
        </div>
        {(() => {
          const colors = getVariantColors(details.variant ? { node: { ...node, variants: { edges: [{ node: details.variant }] } } } : product);
          if (colors.length === 0) return null;
          return (
            <div className="flex items-center gap-1.5 pt-1 flex-row-reverse">
              {colors.slice(0, 5).map((c) => (
                <span
                  key={c}
                  className="h-4 w-4 rounded-full border border-white/20 shadow-xs"
                  style={{ backgroundColor: c }}
                  title={c}
                />
              ))}
              {colors.length > 5 && (
                <span className="text-[10px] text-muted-foreground font-shop-body">+{colors.length - 5}</span>
              )}
            </div>
          );
        })()}
      </div>

      {/* Gold corner accent */}
      <div className="pointer-events-none absolute -right-px -top-px h-12 w-12 border-r-2 border-t-2 border-gold/0 rounded-tr-2xl transition-all duration-500 group-hover:border-gold/80" />
      <div className="pointer-events-none absolute -bottom-px -left-px h-12 w-12 border-b-2 border-l-2 border-gold/0 rounded-bl-2xl transition-all duration-500 group-hover:border-gold/80" />
    </Link>
    {purchaseMode && <ProductPurchaseDialog product={product} initialVariantId={variantId} mode={purchaseMode} onClose={() => setPurchaseMode(null)} />}
    </>
  );
};
