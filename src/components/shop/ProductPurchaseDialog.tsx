import { cardPhotoUrl } from "@/lib/shopPhotoThumb";
import { useState } from "react";
import { ShoppingBag, Zap, Loader2, Check } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { findVariantImageIndex, type ShopifyProduct } from "@/lib/shopify";
import { prepareProductPurchase } from "@/lib/productPurchase";
import { useCartStore } from "@/stores/cartStore";
import { useQuickPurchaseStore } from "@/stores/quickPurchaseStore";
import { useNavigate } from "@/lib/router-compat";
import { PriceTag } from "./PriceTag";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function ProductPurchaseDialog({ product, mode, quantity = 1, initialVariantId, onClose }: {
  product: ShopifyProduct; mode: "cart" | "quick"; quantity?: number; initialVariantId?: string; onClose: () => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(() => product.node.variants.edges.find(({ node }) => node.id === initialVariantId && node.availableForSale)?.node.id ?? null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const variants = product.node.variants.edges.map((edge) => edge.node).filter((variant) => variant.availableForSale);
  const selected = variants.find((variant) => variant.id === selectedId);
  const imageIndex = selected ? findVariantImageIndex(product.node, selected.id) : 0;
  const image = imageIndex === null ? null : product.node.images.edges[imageIndex]?.node;
  const confirm = async () => {
    const item = prepareProductPurchase(product, selectedId, quantity);
    if (!item) { toast.error("בחרי צבע זמין וכמות שקיימת במלאי"); return; }
    setBusy(true);
    try {
      if (mode === "quick") {
        useQuickPurchaseStore.getState().start(item);
        onClose();
        navigate("/checkout?quick=1");
      } else if (await useCartStore.getState().addItem(item)) {
        toast.success("נוסף לעגלה", { description: `${product.node.title} · ${item.variantTitle}`, position: "top-center" });
        onClose();
      }
    } finally { setBusy(false); }
  };
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
    <DialogContent dir="rtl" className="max-w-md w-[calc(100%-2rem)] max-h-[85dvh] overflow-y-auto border-gold/30 bg-background font-shop-body rounded-lg">
      <DialogTitle className="pt-5 text-right font-shop text-xl text-gold">בחרי צבע</DialogTitle>
      <DialogDescription className="text-right">{product.node.title}</DialogDescription>
      <div className="h-48 flex items-center justify-center bg-secondary/20 rounded-lg overflow-hidden">
        {image ? <img src={cardPhotoUrl(image)} alt={image.altText || product.node.title} className="h-full w-full object-contain" /> : <p className="text-sm text-muted-foreground">אין תמונה לצבע {selected?.title}</p>}
      </div>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="צבעים זמינים">
        {variants.map((variant) => {
          const color = variant.selectedOptions.find((option) => option.name === "צבע")?.value;
          return <Button key={variant.id} type="button" variant="outline" aria-pressed={selectedId === variant.id}
            onClick={() => setSelectedId(variant.id)} className={cn("min-h-12 h-auto py-3 whitespace-normal justify-start border-gold/30", selectedId === variant.id && "border-gold bg-gold/10 text-gold")}>
            {color?.startsWith("#") && <span className="h-5 w-5 shrink-0 rounded-full border border-border" style={{ backgroundColor: color }} />}
            <span className="flex-1 break-words">{variant.title === "Default" ? "הדגם המוצג" : variant.title}</span>
            {selectedId === variant.id && <Check className="h-4 w-4 shrink-0" />}
          </Button>;
        })}
      </div>
      {variants.length === 0 && <p className="text-muted-foreground">המוצר אזל מהמלאי</p>}
      <PriceTag adminPrice={Number(selected?.price.amount ?? product.node.priceRange.minVariantPrice.amount)} productType={product.node.productType} />
      <Button type="button" onClick={confirm} disabled={!selected || busy} className="w-full min-h-12 bg-gradient-gold text-primary-foreground font-bold">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "quick" ? <Zap className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
        {mode === "quick" ? "המשיכי לקופה" : "הוסיפי לעגלה"}
      </Button>
    </DialogContent>
  </Dialog>;
}