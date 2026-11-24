import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import Wishlist from "@/pages/Wishlist";

export const Route = createFileRoute("/wishlist")({
  head: () =>
    seoHead({
      title: "מועדפים | באמונה שלמה",
      description: "המוצרים ששמרת לעצמך בחנות המטפחות של באמונה שלמה — מטפחות פרימיום בעבודת יד.",
      path: "/wishlist", noIndex: true,
    }),
  component: Wishlist,
});
