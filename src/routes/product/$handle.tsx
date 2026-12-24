import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { seoHead } from "@/lib/seo";
import ProductDetail from "@/pages/ProductDetail";

const FALLBACK_DESC = "מטפחת יוקרה מבית באמונה שלמה — עבודת יד, בדים נבחרים ועיטורים ייחודיים.";

export const Route = createFileRoute("/product/$handle")({
  validateSearch: (search: Record<string, unknown>): { variant?: string } =>
    typeof search["variant"] === "string" ? { variant: search["variant"] } : {},
  // Only the name/description for the link preview; the page loads the full product itself.
  loader: async ({ params }) => {
    try {
      const { data } = await supabase
        .from("products")
        .select("title, description")
        .eq("slug", params.handle)
        .is("deleted_at", null)
        .maybeSingle();
      return { title: data?.title ?? null, description: data?.description ?? null };
    } catch {
      return { title: null, description: null };
    }
  },
  head: ({ loaderData, params }) => {
    const title = loaderData?.title;
    return seoHead({
      title: title ? `${title} | באמונה שלמה` : "מוצר | באמונה שלמה",
      description: (loaderData?.description || "").slice(0, 155) || FALLBACK_DESC,
      path: `/product/${params.handle}`,
      type: "product",
    });
  },
  component: ProductDetail,
});
