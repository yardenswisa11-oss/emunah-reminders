import { useEffect, useState } from "react";
import ShopFooter from "@/components/shop/ShopFooter";
import { ProductCard } from "@/components/shop/ProductCard";
import ShopHeader from "@/components/shop/ShopHeader";
import { Loader2, ShoppingBag } from "lucide-react";
import {
  ShopifyProduct,
  storefrontApiRequest,
  STOREFRONT_PRODUCTS_QUERY,
} from "@/lib/shopify";


const Shop = () => {
  const [products, setProducts] = useState<ShopifyProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "חנות כיסויי ראש | באמונה שלמה";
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

  return (
    <div className="min-h-screen bg-background">
      <ShopHeader />
      <main className="max-w-7xl mx-auto px-4 py-8" dir="rtl">
        <header className="text-center mb-12 space-y-4">
          <p className="text-xl md:text-2xl text-gold font-heading font-bold">
            מטפחות מעוצבות
          </p>
          <p className="text-lg text-gold/90 font-heading">
            המטפחת שלך היא הכתר שלך 👑
          </p>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            מבחר כיסויי ראש איכותיים לאישה היהודייה - בצניעות ובאהבה
          </p>
        </header>


        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-gold" />
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20 space-y-4">
            <ShoppingBag className="h-16 w-16 text-muted-foreground mx-auto" />
            <h2 className="text-2xl font-bold">אין מוצרים עדיין</h2>
            <p className="text-muted-foreground max-w-md mx-auto">
              ספרי לי בצ'אט אילו כיסויי ראש את רוצה למכור (שם, תיאור, מחיר) ואני אוסיף אותם לחנות.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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

export default Shop;
