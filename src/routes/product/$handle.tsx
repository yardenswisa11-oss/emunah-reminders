import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { seoHead } from "@/lib/seo";
import ProductDetail from "@/pages/ProductDetail";
import ShopHeader from "@/components/shop/ShopHeader";
import { Loader2 } from "lucide-react";

const FALLBACK_DESC = "מטפחת יוקרה מבית באמונה שלמה — עבודת יד, בדים נבחרים ועיטורים ייחודיים.";

export const Route = createFileRoute("/product/$handle")({
  validateSearch: (search: Record<string, unknown>): { variant?: string } =>
    typeof search["variant"] === "string" ? { variant: search["variant"] } : {},
  // Replace the outgoing shop immediately, before scroll restoration exposes its video.
  pendingMs: 0,
  pendingMinMs: 0,
  pendingComponent: () => (
    <div className="min-h-screen bg-background font-shop-body" dir="rtl">
      <ShopHeader />
      <main className="flex min-h-screen flex-col items-center gap-3 pt-20"
        role="status" aria-label="טוענת את המוצר">
        <Loader2 className="h-10 w-10 animate-spin text-gold" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">טוענת את המוצר…</p>
      </main>
    </div>
  ),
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
