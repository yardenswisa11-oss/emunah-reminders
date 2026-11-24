import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import Privacy from "@/pages/Privacy";

export const Route = createFileRoute("/privacy")({
  head: () =>
    seoHead({
      title: "מדיניות פרטיות | באמונה שלמה",
      description: "מדיניות הפרטיות של באמונה שלמה — כיצד אנו אוספים, שומרים ומגנים על המידע האישי שלך.",
      path: "/privacy",
    }),
  component: Privacy,
});
