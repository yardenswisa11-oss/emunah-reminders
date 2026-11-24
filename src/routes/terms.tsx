import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import Terms from "@/pages/Terms";

export const Route = createFileRoute("/terms")({
  head: () =>
    seoHead({
      title: "תקנון השימוש | באמונה שלמה",
      description: "תנאי השימוש באתר ובאפליקציה של באמונה שלמה — מטפחות מעוצבות, תוכן תורני ושירותי קהילה.",
      path: "/terms",
    }),
  component: Terms,
});
