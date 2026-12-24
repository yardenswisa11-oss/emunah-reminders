// Shop data layer — now backed by Lovable Cloud (Supabase) instead of Shopify.
// The exports keep the original "Shopify-like" shape so existing UI components
// (ProductCard, ProductDetail, Shop, Wishlist, CartDrawer) keep working unchanged.

import { supabase } from "@/integrations/supabase/client";

export const CURRENCY_CODE = "ILS";

export interface ShopifyProduct {
  node: {
    id: string;
    title: string;
    description: string;
    handle: string;
    productType?: string[];
    tags?: string[];
    priceRange: {
      minVariantPrice: { amount: string; currencyCode: string };
    };
    images: {
      edges: Array<{ node: { url: string; thumbUrl?: string | null; altText: string | null } }>;
    };
    variants: {
      edges: Array<{
        node: {
          id: string;
          title: string;
          price: { amount: string; currencyCode: string };
          availableForSale: boolean;
          selectedOptions: Array<{ name: string; value: string }>;
        };
      }>;
    };
    options: Array<{ name: string; values: string[] }>;
  };
}

// Sentinel query strings — kept exported for backwards-compatibility with
// imports across the app. They're now opaque identifiers used by
// storefrontApiRequest() to decide what to fetch from the database.
export const STOREFRONT_PRODUCTS_QUERY = "__SHOP_PRODUCTS_QUERY__";
export const PRODUCT_BY_HANDLE_QUERY = "__SHOP_PRODUCT_BY_HANDLE_QUERY__";
export const PRODUCTS_BY_IDS_QUERY = "__SHOP_PRODUCTS_BY_IDS_QUERY__";

// ---------------------------------------------------------------------------
// internals
// ---------------------------------------------------------------------------

type DbProduct = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  product_type: string[] | null;
  tags: string[] | null;
  price: number | string;
  active: boolean;
  sort_order: number;
  product_images: Array<{ url: string; thumb_url: string | null; alt_text: string | null; position: number }>;
  product_variants: Array<{
    id: string;
    title: string;
    price: number | string;
    stock: number;
    options: Array<{ name: string; value: string }> | null;
    position: number;
  }>;
};

const SELECT_FIELDS = `
  id, slug, title, description, product_type, tags, price, active, sort_order,
  product_images ( url, thumb_url, alt_text, position ),
  product_variants ( id, title, price, stock, options, position )
`;

// Show the exact price entered in the admin dashboard — no markup, no rounding.
const adjustPrice = (raw: number | string) => {
  const n = parseFloat(String(raw));
  if (!isFinite(n)) return 0;
  return n;
};

function toShopifyProduct(p: DbProduct): ShopifyProduct {
  const sortedImages = [...(p.product_images || [])].sort(
    (a, b) => a.position - b.position
  );
  const sortedVariants = [...(p.product_variants || [])].sort(
    (a, b) => a.position - b.position
  );
  const basePrice = adjustPrice(p.price);
  // Product-level price is authoritative — every variant uses the same price
  // set in the admin dashboard, regardless of what's stored per-variant.
  const variants =
    sortedVariants.length > 0
      ? sortedVariants.map((v) => ({ ...v, price: basePrice }))
      : [
          {
            id: `${p.id}::default`,
            title: "Default",
            price: basePrice,
            stock: 999,
            options: [],
            position: 0,
          },
        ];

  const minPrice = basePrice;



  // Build options list from variants
  const optionsMap: Record<string, Set<string>> = {};
  variants.forEach((v) =>
    (v.options || []).forEach((o) => {
      if (o.name?.startsWith("_")) return; // internal meta (e.g. _image mapping)
      if (!optionsMap[o.name]) optionsMap[o.name] = new Set();
      optionsMap[o.name].add(o.value);
    })
  );

  return {
    node: {
      id: p.id,
      title: p.title,
      description: p.description || "",
      handle: p.slug,
      productType: p.product_type || undefined,
      tags: p.tags || [],
      priceRange: {
        minVariantPrice: {
          amount: String(minPrice),
          currencyCode: CURRENCY_CODE,
        },
      },
      images: {
        edges: sortedImages.map((img) => ({
          node: { url: img.url, thumbUrl: img.thumb_url, altText: img.alt_text },
        })),
      },
      variants: {
        edges: variants.map((v) => ({
          node: {
            id: v.id,
            title: v.title || "Default",
            price: { amount: String(v.price), currencyCode: CURRENCY_CODE },
            availableForSale: (v.stock ?? 0) > 0,
            quantityAvailable: v.stock ?? 0,
            selectedOptions: v.options || [],
          },
        })),
      },
      options: Object.entries(optionsMap).map(([name, vals]) => ({
        name,
        values: Array.from(vals),
      })),
    },
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Drop-in replacement for the old Shopify storefront helper. It dispatches
 * based on the well-known query sentinel strings exported above.
 */
export async function storefrontApiRequest(query: string, variables: any = {}) {
  if (query === STOREFRONT_PRODUCTS_QUERY) {
    const { data, error } = await supabase
      .from("products")
      .select(SELECT_FIELDS)
      .eq("active", true)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })
      .limit(variables?.first ?? 50);
    if (error) throw error;
    return {
      data: {
        products: {
          edges: (data as DbProduct[] | null)?.map((p) => toShopifyProduct(p)) ?? [],
        },
      },
    };
  }

  if (query === PRODUCT_BY_HANDLE_QUERY) {
    const { data, error } = await supabase
      .from("products")
      .select(SELECT_FIELDS)
      .eq("slug", variables.handle)
      .is("deleted_at", null)
      .maybeSingle();
    if (error) throw error;
    return {
      data: {
        product: data ? toShopifyProduct(data as DbProduct).node : null,
      },
    };
  }

  if (query === PRODUCTS_BY_IDS_QUERY) {
    const ids: string[] = variables?.ids || [];
    if (ids.length === 0) return { data: { nodes: [] } };
    const { data, error } = await supabase
      .from("products")
      .select(SELECT_FIELDS)
      .in("id", ids)
      .is("deleted_at", null);
    if (error) throw error;
    return {
      data: {
        nodes: (data as DbProduct[] | null)?.map((p) => toShopifyProduct(p).node) ?? [],
      },
    };
  }

  return { data: {} };
}

// ---------------------------------------------------------------------------
// Variant → image mapping helpers
// ---------------------------------------------------------------------------

type AnyProductNode = ShopifyProduct["node"] | any;

/**
 * Find the image index that best matches a given variant.
 * Strategy:
 *   1. Explicit "_image" mapping set in the admin.
 *   2. Match by image altText containing the variant's color value or title.
 *   Never guesses by position — a color without its own photo gets no photo.
 */
/**
 * The photo the admin actually linked to this variant (explicit "_image"
 * index or an altText match), or null when this color has no photo of its own.
 * A product with a single variant always uses its first photo.
 */
export function findVariantImageIndex(product: AnyProductNode, variantId: string | null | undefined): number | null {
  if (!product) return null;
  const images = product.images?.edges || [];
  if (images.length === 0 || !variantId) return null;
  const variants = product.variants?.edges || [];
  const variant = variants.find((v: any) => v.node.id === variantId)?.node;
  if (!variant) return null;

  // 1. Explicit admin mapping via a hidden option "_image" holding the image index.
  const explicit = variant.selectedOptions?.find((o: any) => o.name === "_image")?.value;
  if (explicit !== undefined && explicit !== "") {
    const n = parseInt(String(explicit), 10);
    if (!isNaN(n) && n >= 0 && n < images.length) return n;
  }

  // 2. Image altText mentioning the color value or variant title.
  const color = variant.selectedOptions?.find((o: any) => o.name === "צבע")?.value?.toLowerCase();
  const title = (variant.title || "").trim().toLowerCase();
  const matchIdx = images.findIndex((img: any) => {
    const alt = (img.node.altText || "").toLowerCase();
    if (!alt) return false;
    if (color && alt.includes(color)) return true;
    if (title && title !== "default" && alt.includes(title)) return true;
    return false;
  });
  if (matchIdx >= 0) return matchIdx;

  // 3. Single-variant product: its photos are by definition this variant.
  if (variants.length <= 1) return 0;
  return null;
}

/** Like findVariantImageIndex but always returns a usable index (falls back to the main photo). */
export function getVariantImageIndex(product: AnyProductNode, variantId: string | null | undefined): number {
  return findVariantImageIndex(product, variantId) ?? 0;
}

export function getVariantImageUrl(product: AnyProductNode, variantId: string | null | undefined): string | undefined {
  const images = product?.images?.edges || [];
  if (images.length === 0) return undefined;
  const idx = getVariantImageIndex(product, variantId);
  return images[idx]?.node?.url || images[0]?.node?.url;
}

