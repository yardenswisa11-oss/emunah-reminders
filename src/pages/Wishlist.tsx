import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ShopHeader from "@/components/shop/ShopHeader";
import { SeoHelmet } from "@/components/SeoHelmet";
import ShopFooter from "@/components/shop/ShopFooter";
import { ProductCard } from "@/components/shop/ProductCard";
import { useWishlistStore } from "@/stores/wishlistStore";
import { PRODUCTS_BY_IDS_QUERY, ShopifyProduct, storefrontApiRequest } from "@/lib/shopify";
import { Button } from "@/components/ui/button";
import { Heart, Loader2 } from "lucide-react";

const Wishlist = () => {
  const ids = useWishlistStore((s) => s.ids);
  const [products, setProducts] = useState<ShopifyProduct[]>([]);
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        if (ids.length === 0) {
          setProducts([]);
          return;
        }
        const data = await storefrontApiRequest(PRODUCTS_BY_IDS_QUERY, { ids });
        const nodes = (data?.data?.nodes || []).filter(Boolean);
        setProducts(nodes.map((n: any) => ({ node: n })));
      } finally {
        setLoading(false);
      }
    })();
  }, [ids]);

  return (
    <div className="min-h-screen bg-background font-shop-body">
      <SeoHelmet
        title="מועדפים | באמונה שלמה"
        description="המוצרים ששמרת לעצמך בחנות המטפחות של באמונה שלמה — מטפחות פרימיום בעבודת יד."
        path="/wishlist"
      />
      <ShopHeader />
      <main dir="rtl" className="max-w-7xl mx-auto px-4 py-12">
        <header className="text-center mb-10 space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-black/40 px-4 py-1.5">
            <Heart className="h-3.5 w-3.5 text-gold" />
            <span className="text-[11px] tracking-[0.25em] uppercase text-gold font-shop font-semibold">
              המועדפים שלך
            </span>
          </div>
          <h1 className="font-shop text-4xl md:text-5xl font-bold text-warm-white">רשימת המשאלות</h1>
          <p className="text-warm-white/70">המוצרים ששמרת לעצמך</p>
        </header>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-gold" />
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20 space-y-4">
            <Heart className="h-16 w-16 text-muted-foreground mx-auto" />
            <h2 className="text-2xl font-shop font-bold">עוד לא הוספת מוצרים</h2>
            <p className="text-muted-foreground">לחצי על הלב בכל מוצר כדי לשמור אותו כאן.</p>
            <Button asChild className="bg-gradient-gold text-black font-bold">
              <Link to="/shop">לחנות</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 md:gap-6">
            {products.map((p) => (
              <ProductCard key={p.node.id} product={p} />
            ))}
          </div>
        )}
      </main>
      <ShopFooter />
    </div>
  );
};

export default Wishlist;
