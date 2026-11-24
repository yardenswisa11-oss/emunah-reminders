import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import Returns from "@/pages/Returns";

export const Route = createFileRoute("/returns")({
  head: () =>
    seoHead({
      title: "מדיניות החזרות | באמונה שלמה",
      description: "מדיניות ביטולים, החזרות והחלפות בחנות באמונה שלמה — מטפחות פרימיום בעבודת יד.",
      path: "/returns",
    }),
  component: Returns,
});
