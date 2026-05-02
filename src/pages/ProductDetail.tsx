import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import TopNav from "@/components/TopNav";
import Footer from "@/components/Footer";
import { CartDrawer } from "@/components/shop/CartDrawer";
import { Button } from "@/components/ui/button";
import { ArrowRight, Loader2, ShoppingBag } from "lucide-react";
import { storefrontApiRequest, PRODUCT_BY_HANDLE_QUERY } from "@/lib/shopify";
import { useCartStore } from "@/stores/cartStore";
import { toast } from "sonner";

const ProductDetail = () => {
  const { handle } = useParams<{ handle: string }>();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const addItem = useCartStore((s) => s.addItem);
  const isLoading = useCartStore((s) => s.isLoading);

  useEffect(() => {
    if (!handle) return;
    (async () => {
      try {
        const data = await storefrontApiRequest(PRODUCT_BY_HANDLE_QUERY, { handle });
        const p = data?.data?.product;
        setProduct(p);
        if (p?.variants?.edges?.[0]) setSelectedVariantId(p.variants.edges[0].node.id);
        if (p) document.title = `${p.title} | באמונה שלמה`;
      } finally {
        setLoading(false);
      }
    })();
  }, [handle]);

  const variant = product?.variants?.edges?.find(
    (v: any) => v.node.id === selectedVariantId
  )?.node;

  const handleAdd = async () => {
    if (!variant || !product) return;
    await addItem({
      product: { node: product },
      variantId: variant.id,
      variantTitle: variant.title,
      price: variant.price,
      quantity: 1,
      selectedOptions: variant.selectedOptions || [],
    });
    toast.success("נוסף לעגלה", { position: "top-center" });
  };

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="max-w-6xl mx-auto px-4 py-8" dir="rtl">
        <div className="flex items-center justify-between mb-6">
          <Button asChild variant="ghost" className="gap-2">
            <Link to="/shop">
              <ArrowRight className="h-4 w-4" />
              חזרה לחנות
            </Link>
          </Button>
          <CartDrawer />
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-gold" />
          </div>
        ) : !product ? (
          <div className="text-center py-20">המוצר לא נמצא</div>
        ) : (
          <div className="grid md:grid-cols-2 gap-8">
            <div className="aspect-square bg-secondary/20 rounded-lg overflow-hidden">
              {product.images.edges[0]?.node ? (
                <img
                  src={product.images.edges[0].node.url}
                  alt={product.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <ShoppingBag className="h-20 w-20 text-muted-foreground" />
                </div>
              )}
            </div>
            <div className="space-y-6 text-right">
              <h1 className="text-3xl md:text-4xl font-bold text-gradient-gold">
                {product.title}
              </h1>
              <p className="text-2xl font-bold text-gold">
                {variant
                  ? `${parseFloat(variant.price.amount).toFixed(2)} ${variant.price.currencyCode}`
                  : ""}
              </p>
              <p className="text-muted-foreground whitespace-pre-line">{product.description}</p>

              {product.variants.edges.length > 1 && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">בחרי וריאציה:</label>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.edges.map((v: any) => (
                      <Button
                        key={v.node.id}
                        variant={selectedVariantId === v.node.id ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedVariantId(v.node.id)}
                        disabled={!v.node.availableForSale}
                      >
                        {v.node.title}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              <Button
                onClick={handleAdd}
                disabled={isLoading || !variant?.availableForSale}
                size="lg"
                className="w-full bg-gradient-gold text-navy-deep hover:opacity-90 font-bold"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : !variant?.availableForSale ? (
                  "אזל מהמלאי"
                ) : (
                  <>
                    <ShoppingBag className="w-5 h-5 ml-2" />
                    הוסף לעגלה
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default ProductDetail;
