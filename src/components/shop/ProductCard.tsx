import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, ShoppingBag } from "lucide-react";
import { useCartStore } from "@/stores/cartStore";
import { ShopifyProduct } from "@/lib/shopify";
import { toast } from "sonner";

export const ProductCard = ({ product }: { product: ShopifyProduct }) => {
  const addItem = useCartStore((s) => s.addItem);
  const isLoading = useCartStore((s) => s.isLoading);
  const node = product.node;
  const variant = node.variants.edges[0]?.node;
  const image = node.images.edges[0]?.node;

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!variant) return;
    await addItem({
      product,
      variantId: variant.id,
      variantTitle: variant.title,
      price: variant.price,
      quantity: 1,
      selectedOptions: variant.selectedOptions || [],
    });
    toast.success("נוסף לעגלה", {
      description: node.title,
      position: "top-center",
    });
  };

  return (
    <Card className="overflow-hidden border-gold/20 bg-card/50 backdrop-blur hover:border-gold/50 transition-all hover:shadow-gold-lg group">
      <Link to={`/product/${node.handle}`} className="block">
        <div className="aspect-square bg-secondary/20 overflow-hidden">
          {image ? (
            <img
              src={image.url}
              alt={image.altText || node.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              <ShoppingBag className="h-12 w-12" />
            </div>
          )}
        </div>
        <div className="p-4 space-y-2">
          <h3 className="font-bold text-lg line-clamp-2 text-right">{node.title}</h3>
          <p className="text-sm text-muted-foreground line-clamp-2 text-right">
            {node.description}
          </p>
          <p className="text-xl font-bold text-gold text-right">
            {parseFloat(node.priceRange.minVariantPrice.amount).toFixed(2)}{" "}
            {node.priceRange.minVariantPrice.currencyCode}
          </p>
        </div>
      </Link>
      <div className="p-4 pt-0">
        <Button
          onClick={handleAdd}
          disabled={isLoading || !variant?.availableForSale}
          className="w-full bg-gradient-gold text-navy-deep hover:opacity-90 font-bold"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : !variant?.availableForSale ? (
            "אזל מהמלאי"
          ) : (
            <>
              <ShoppingBag className="w-4 h-4 ml-2" />
              הוסף לעגלה
            </>
          )}
        </Button>
      </div>
    </Card>
  );
};
