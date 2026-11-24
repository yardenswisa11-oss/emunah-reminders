import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import Checkout from "@/pages/Checkout";

export const Route = createFileRoute("/checkout")({
  head: () =>
    seoHead({
      title: "קופה | באמונה שלמה",
      description: "השלימי את הרכישה בחנות המטפחות של באמונה שלמה — מטפחות פרימיום בעבודת יד, משלוח עד הבית.",
      path: "/checkout", noIndex: true,
    }),
  component: Checkout,
});
