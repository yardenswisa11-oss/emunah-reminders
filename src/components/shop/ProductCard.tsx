import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Loader2, ShoppingBag, Heart, Eye } from "lucide-react";
import { useCartStore } from "@/stores/cartStore";
import { useWishlistStore } from "@/stores/wishlistStore";
import { ShopifyProduct } from "@/lib/shopify";
import { isPromoEligible, getOriginalPrice, getEffectivePrice, isSaleItem, PROMO_PERCENT } from "@/lib/promo";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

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

export const ProductCard = ({ product }: { product: ShopifyProduct }) => {
  const addItem = useCartStore((s) => s.addItem);
  const isLoading = useCartStore((s) => s.isLoading);
  const toggleWish = useWishlistStore((s) => s.toggle);
  const inWish = useWishlistStore((s) => s.ids.includes(product.node.id));

  const node = product.node;
  const variant =
    node.variants.edges.find((v) => v.node.availableForSale)?.node ||
    node.variants.edges[0]?.node;
  const image = node.images.edges[0]?.node;
  const image2 = node.images.edges[1]?.node;
  // Only mark the whole product as sold out when EVERY variant is unavailable.
  const soldOut = node.variants.edges.length > 0
    && node.variants.edges.every((v) => !v.node.availableForSale);
  const isNew = node.tags?.includes("new") || node.tags?.includes("חדש");

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!variant) return;
    const rawPrice = parseFloat(variant.price.amount);
    const effective = getEffectivePrice(rawPrice, node.productType);
    await addItem({
      product,
      variantId: variant.id,
      variantTitle: variant.title,
      price: { ...variant.price, amount: effective.toString() },
      quantity: 1,
      selectedOptions: variant.selectedOptions || [],
    });
    toast.success("נוסף לעגלה", { description: node.title, position: "top-center" });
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
    <Link
      ref={cardRef}
      to={`/product/${node.handle}`}
      style={{ perspective: "1000px" }}
      className={cn(
        "group relative block overflow-visible rounded-2xl border border-gold/15 bg-gradient-to-b from-card to-black/60 transition-all duration-500 hover:border-gold/60 hover:shadow-gold-lg hover:-translate-y-2 hover:z-20",
        active && "border-gold/60 shadow-gold-lg -translate-y-2 z-20"
      )}
    >
      {/* Image */}
      <div className="relative aspect-[3/4] overflow-hidden rounded-t-2xl bg-secondary/30">
        {image ? (
          <>
            <img
              src={image.url}
              alt={image.altText || node.title}
              loading="lazy"
              decoding="async"
              style={{ transformOrigin: "center center" }}
              className={cn(
                "absolute inset-0 h-full w-full object-contain transition-all duration-500 ease-out will-change-transform",
                image2
                  ? "group-hover:opacity-0 group-hover:scale-125 group-hover:-translate-y-2 group-hover:drop-shadow-[0_25px_35px_rgba(212,175,55,0.45)]"
                  : "group-hover:scale-125 group-hover:-translate-y-2 group-hover:drop-shadow-[0_25px_35px_rgba(212,175,55,0.45)]",
                active && (image2
                  ? "opacity-0 scale-125 -translate-y-2 drop-shadow-[0_25px_35px_rgba(212,175,55,0.45)]"
                  : "scale-125 -translate-y-2 drop-shadow-[0_25px_35px_rgba(212,175,55,0.45)]")
              )}
            />
            {image2 && (
              <img
                src={image2.url}
                alt={image2.altText || node.title}
                loading="lazy"
                decoding="async"
                style={{ transformOrigin: "center center" }}
                className={cn(
                  "absolute inset-0 h-full w-full object-contain opacity-0 transition-all duration-500 ease-out will-change-transform group-hover:opacity-100 group-hover:scale-125 group-hover:-translate-y-2 group-hover:drop-shadow-[0_25px_35px_rgba(212,175,55,0.45)]",
                  active && "opacity-100 scale-125 -translate-y-2 drop-shadow-[0_25px_35px_rgba(212,175,55,0.45)]"
                )}
              />
            )}

          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            <ShoppingBag className="h-12 w-12" />
          </div>
        )}

        {/* Gradient overlay */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60" />

        {/* Top badges */}
        <div className="absolute right-3 top-3 flex flex-col gap-2 z-10">
          {isNew && (
            <span className="rounded-full bg-gradient-to-l from-gold-bright to-gold px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-black shadow-gold">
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
            "absolute left-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition-all hover:scale-110",
            inWish
              ? "border-gold bg-gold text-black shadow-gold"
              : "border-gold/40 bg-black/60 text-gold hover:border-gold"
          )}
        >
          <Heart className={cn("h-4 w-4", inWish && "fill-current")} />
        </button>

        {/* Always-visible action bar */}
        <div className="absolute inset-x-3 bottom-3 z-10 flex gap-2">
          <Button
            onClick={handleAdd}
            disabled={isLoading || soldOut}
            size="sm"
            className="flex-1 bg-gradient-gold text-black font-bold shadow-gold hover:shadow-gold-lg"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <ShoppingBag className="h-4 w-4 ml-1" />
                {soldOut ? "אזל" : "הוסיפי לעגלה"}
              </>
            )}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-9 w-9 p-0 border-gold/60 bg-black/70 text-gold backdrop-blur"
            aria-label="צפי במוצר"
          >
            <Eye className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Info */}
      <div className="p-4 text-right space-y-1.5">
        {node.productType && node.productType.length > 0 && (
          <p className="text-[10px] uppercase tracking-[0.2em] text-gold/70 font-shop-body">
            {node.productType.join(" · ")}
          </p>
        )}
        <h3 className="font-shop font-semibold text-base line-clamp-1 text-warm-white group-hover:text-gold transition-colors">
          {node.title}
        </h3>
        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] text-muted-foreground font-shop-body">📦 משלוח חינם מעל 350 ₪</span>
          {(() => {
            const admin = parseFloat(node.priceRange.minVariantPrice.amount);
            const saleItem = isSaleItem(node.productType);
            const sale = getEffectivePrice(admin, node.productType);
            const original = saleItem ? admin : (isPromoEligible(node.productType) ? getOriginalPrice(admin) : null);
            return (
              <div className="flex items-baseline gap-1.5">
                {original && original > sale && (
                  <>
                    <span className="rounded-md bg-gold/15 px-1.5 py-0.5 text-[10px] font-bold text-gold border border-gold/40">
                      -{PROMO_PERCENT}%
                    </span>
                    <span className="text-xs text-warm-white/50 line-through font-shop-body">
                      ₪{original}
                    </span>
                  </>
                )}
                <p className="text-lg font-shop font-bold text-gold">
                  ₪{sale.toFixed(0)}
                </p>
              </div>
            );
          })()}
        </div>
        {(() => {
          const colors = getVariantColors(product);
          if (colors.length === 0) return null;
          return (
            <div className="flex items-center gap-1.5 pt-1 flex-row-reverse">
              {colors.slice(0, 5).map((c) => (
                <span
                  key={c}
                  className="h-4 w-4 rounded-full border border-white/20 shadow-sm"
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
  );
};
