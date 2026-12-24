import { findVariantImageIndex, type ShopifyProduct } from "./shopify";
import { isScarfProduct } from "./shopCampaignLinks";

export type ShopColorCard = { key: string; product: ShopifyProduct; variantId?: string };

/** Display entries retain the original product, variants, stock and prices. */
export function shopColorCards(products: ShopifyProduct[]): ShopColorCard[] {
  return products.flatMap((product) => {
    if (!isScarfProduct(product.node.productType)) return [{ key: product.node.id, product }];
    return product.node.variants.edges.length
      ? product.node.variants.edges
        .filter(({ node }) => Boolean(colorCardDetails(product, node.id).image?.url))
        .map(({ node }) => ({ key: `${product.node.id}:${node.id}`, product, variantId: node.id }))
      : [{ key: product.node.id, product }];
  });
}

export function colorCardDetails(product: ShopifyProduct, variantId?: string) {
  const variant = product.node.variants.edges.find(({ node }) => node.id === variantId)?.node;
  const colorName = variant?.title && variant.title !== "Default" ? variant.title : "";
  const imageIndex = variant ? findVariantImageIndex(product.node, variant.id) : 0;
  return {
    variant,
    title: colorName ? `${product.node.title} · ${colorName}` : product.node.title,
    image: imageIndex === null ? undefined : product.node.images.edges[imageIndex]?.node,
    href: `/product/${product.node.handle}${variant ? `?variant=${encodeURIComponent(variant.id)}` : ""}`,
  };
}

export function initialProductVariant(product: ShopifyProduct["node"], requestedId: string | null) {
  return product.variants.edges.find(({ node }) => node.id === requestedId)?.node.id
    ?? product.variants.edges[0]?.node.id ?? null;
}