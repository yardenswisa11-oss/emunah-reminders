import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import Giveaway from "@/pages/Giveaway";

export const Route = createFileRoute("/giveaway")({
  head: () =>
    seoHead({
      title: "מטפחת מעוצבת במתנה | הגרלת אוגוסט — באמונה שלמה",
      description: "הגרלת חודש אוגוסט: מחלקים מטפחת מעוצבת במתנה. ההשתתפות עד 31.8.2026 — משתפות את הסרטון בטיקטוק או באינסטגרם.",
      path: "/giveaway",
    }),
  component: Giveaway,
});
