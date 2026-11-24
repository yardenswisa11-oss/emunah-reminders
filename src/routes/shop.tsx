import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import Shop from "@/pages/Shop";

export const Route = createFileRoute("/shop")({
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
  component: Shop,
});
