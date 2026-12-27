import { findVariantImageIndex, type ShopifyProduct } from "./shopify";
import { isScarfProduct } from "./shopCampaignLinks";

export type ShopColorCard = { key: string; product: ShopifyProduct; variantId?: string };

export type PurchasedVariant = { product_id: string; variant_id: string; sold: number };

/** Keep the sales ranking and never expand an ordered color into its siblings. */
export function bestsellerColorCards(products: ShopifyProduct[], sales: PurchasedVariant[]): ShopColorCard[] {
  const byId = new Map(products.map((product) => [product.node.id, product]));
  const seen = new Set<string>();
  return sales.flatMap((sale) => {
    const product = byId.get(sale.product_id);
    const key = `${sale.product_id}:${sale.variant_id}`;
    if (!product || sale.sold <= 0 || seen.has(key)) return [];
    const details = colorCardDetails(product, sale.variant_id);
    if (!details.variant || !details.image?.url) return [];
    seen.add(key);
    return [{ key, product, variantId: sale.variant_id }];
  });
}

/** Display entries retain the original product, variants, stock and prices. */
export function shopColorCards(products: ShopifyProduct[]): ShopColorCard[] {
  const groups = products.map((product) => {
    if (!isScarfProduct(product.node.productType)) return [{ key: product.node.id, product }];
    return product.node.variants.edges.length
      ? product.node.variants.edges
        .filter(({ node }) => Boolean(colorCardDetails(product, node.id).image?.url))
        .map(({ node }) => ({ key: `${product.node.id}:${node.id}`, product, variantId: node.id }))
      : [{ key: product.node.id, product }];
  });
  // Show one color from each model before returning for its next color.
  // Stable ordering keeps refreshes and server/client rendering consistent.
  const cards: ShopColorCard[] = [];
  const rounds = Math.max(0, ...groups.map((group) => group.length));
  for (let round = 0; round < rounds; round += 1) {
    for (const group of groups) {
      const card = group[round];
      if (card) cards.push(card);
    }
  }
  return cards;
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

/** Generic cards on every device identify one color, preferring a photographed available option. */
export function mobileCardVariant(product: ShopifyProduct) {
  const variants = product.node.variants.edges.map(({ node }) => node);
  const pictured = variants.filter((variant) => colorCardDetails(product, variant.id).image?.url);
  return pictured.find((variant) => variant.availableForSale) ?? pictured[0]
    ?? variants.find((variant) => variant.availableForSale) ?? variants[0];
}

export function initialProductVariant(product: ShopifyProduct["node"], requestedId: string | null) {
  return product.variants.edges.find(({ node }) => node.id === requestedId)?.node.id
    ?? product.variants.edges[0]?.node.id ?? null;
}