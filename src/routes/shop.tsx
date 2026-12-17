import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import Shop from "@/pages/Shop";
import { STOREFRONT_PRODUCTS_QUERY, storefrontApiRequest, type ShopifyProduct } from "@/lib/shopify";

export const Route = createFileRoute("/shop")({
  // Products come with the page itself, so a weak connection on the phone
  // can't leave the shopper with an empty shop; null lets the browser retry.
  loader: async (): Promise<{ products: ShopifyProduct[] | null }> => {
    try {
      const res = await storefrontApiRequest(STOREFRONT_PRODUCTS_QUERY, { first: 50 });
      return { products: res?.data?.products?.edges ?? [] };
    } catch (e) {
      console.error(e);
      return { products: null };
    }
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
  const { products } = routeApi.useLoaderData();
  return <Shop initialProducts={products} />;
}
