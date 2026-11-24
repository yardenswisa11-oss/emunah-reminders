import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import Accessibility from "@/pages/Accessibility";

export const Route = createFileRoute("/accessibility")({
  head: () =>
    seoHead({
      title: "הצהרת נגישות | באמונה שלמה",
      description: "הצהרת הנגישות של באמונה שלמה — המחויבות להנגשת השירות לכלל הציבור, כולל אנשים עם מוגבלויות.",
      path: "/accessibility",
    }),
  component: Accessibility,
});
