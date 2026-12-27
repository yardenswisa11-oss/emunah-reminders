import type { ShopifyProduct } from "@/lib/shopify";
import type { CartItem } from "@/stores/cartStore";
import { getEffectivePrice } from "@/lib/promo";

/** Mobile cards add their pictured color; never substitute a sold-out color. */
export function prepareCardPurchase(product: ShopifyProduct, variantId?: string): Omit<CartItem, "lineId"> | null {
  if (variantId) return prepareProductPurchase(product, variantId, 1);
  const available = product.node.variants.edges.filter(({ node }) => node.availableForSale);
  return available.length === 1 ? prepareProductPurchase(product, available[0]?.node.id ?? null, 1) : null;
}

export function prepareProductPurchase(product: ShopifyProduct, variantId: string | null, quantity: number): Omit<CartItem, "lineId"> | null {
  const variant = product.node.variants.edges.find((edge) => edge.node.id === variantId)?.node;
  if (!variant?.availableForSale || !Number.isInteger(quantity) || quantity < 1) return null;
  const stock = (variant as typeof variant & { quantityAvailable?: number }).quantityAvailable;
  if (stock !== undefined && quantity > stock) return null;
  return {
    product, variantId: variant.id, variantTitle: variant.title,
    price: { ...variant.price, amount: String(getEffectivePrice(Number(variant.price.amount), product.node.productType)) },
    quantity, selectedOptions: variant.selectedOptions,
  };
}