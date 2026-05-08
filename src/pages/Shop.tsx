import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import TopNav from "@/components/TopNav";
import Footer from "@/components/Footer";
import { ProductCard } from "@/components/shop/ProductCard";
import { CartDrawer } from "@/components/shop/CartDrawer";
import { Button } from "@/components/ui/button";
import { ArrowRight, Loader2, ShoppingBag } from "lucide-react";
import {
  ShopifyProduct,
  storefrontApiRequest,
  STOREFRONT_PRODUCTS_QUERY,
} from "@/lib/shopify";
import logo from "@/assets/logo.png";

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
      <TopNav />
      <main className="max-w-7xl mx-auto px-4 py-8" dir="rtl">
        <div className="flex items-center justify-between mb-8">
          <Button asChild variant="ghost" className="gap-2">
            <Link to="/">
              <ArrowRight className="h-4 w-4" />
              חזרה לדף הבית
            </Link>
          </Button>
          <CartDrawer />
        </div>

        <header className="text-center mb-12 space-y-4">
          <img
            src={logo}
            alt="באמונה שלמה"
            className="h-28 md:h-36 w-auto mx-auto object-contain"
          />
          <p className="text-lg md:text-xl font-heading text-gradient-gold font-semibold">
            מטפחות מעוצבות | המטפחת שלך זה הכתר שלך
          </p>
          <h1 className="text-4xl md:text-5xl font-bold text-gradient-gold">
            חנות כיסויי ראש
          </h1>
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
      <Footer />
    </div>
  );
};

export default Shop;
