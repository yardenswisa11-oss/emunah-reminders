import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import About from "@/pages/About";

export const Route = createFileRoute("/about")({
  head: () =>
    seoHead({
      title: "אודות | באמונה שלמה - מטפחות מעוצבות",
      description: "סיפור המותג באמונה שלמה - מטפחות וכיסויי ראש מעוצבים בעבודת יד, באיכות פרימיום ובאהבה לאישה היהודייה.",
      path: "/about",
    }),
  component: About,
});
