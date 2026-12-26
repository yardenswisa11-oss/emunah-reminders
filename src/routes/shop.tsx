import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import Shop from "@/pages/Shop";
import { STOREFRONT_PRODUCTS_QUERY, storefrontApiRequest, type ShopifyProduct } from "@/lib/shopify";
import { supabase } from "@/integrations/supabase/client";

type CategoryOverrides = Record<
  string,
  { image_url: string | null; label: string | null; subtitle: string | null; promo_text: string | null }
>;

// The owner's own category photos and texts arrive with the page, so the
// built-in photos never flash first on a slow connection; null lets the browser retry.
async function loadCategoryOverrides(): Promise<CategoryOverrides | null> {
  try {
    const { data, error } = await supabase
      .from("category_images")
      .select("key, image_url, label, subtitle, promo_text");
    if (error || !data) return null;
    const map: CategoryOverrides = {};
    for (const r of data) {
      map[r.key] = { image_url: r.image_url, label: r.label, subtitle: r.subtitle, promo_text: r.promo_text };
    }
    return map;
  } catch (e) {
    console.error(e);
    return null;
  }
}

async function loadProducts(): Promise<ShopifyProduct[] | null> {
  try {
    const res = await storefrontApiRequest(STOREFRONT_PRODUCTS_QUERY, { first: 50 });
    return res?.data?.products?.edges ?? [];
  } catch (e) {
    console.error(e);
    return null;
  }
}

export const Route = createFileRoute("/shop")({
  // Products come with the page itself, so a weak connection on the phone
  // can't leave the shopper with an empty shop; null lets the browser retry.
  loader: async (): Promise<{ products: ShopifyProduct[] | null; categoryOverrides: CategoryOverrides | null }> => {
    const [products, categoryOverrides] = await Promise.all([loadProducts(), loadCategoryOverrides()]);
    return { products, categoryOverrides };
  },
  head: () => {
    const h = seoHead({
      title: "חנות מטפחות יוקרה | באמונה שלמה",
      description: "קולקציית מטפחות פרימיום בעבודת יד — תחרה, פייטים, נפחים ומטפחות משולבות. משלוח חינם מעל 450 ₪. כי המטפחת שלך היא הכתר שלך.",
      path: "/shop",
    });
    return {
      ...h,
      links: [
        ...h.links,
        // Start downloading the hero cover photo right away
        {
          rel: "preload",
          as: "image",
          href: "/__l5e/assets-v1/082ace89-734d-4005-ac3b-d51b9e765c52/hero-video-poster.jpg",
          fetchPriority: "high",
        },
      ],
    };
  },
  component: ShopPage,
});

const routeApi = getRouteApi("/shop");

function ShopPage() {
  const { products, categoryOverrides } = routeApi.useLoaderData();
  return <Shop initialProducts={products} initialCategoryOverrides={categoryOverrides} />;
}
