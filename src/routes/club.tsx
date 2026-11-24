import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import Club from "@/pages/Club";

export const Route = createFileRoute("/club")({
  head: () =>
    seoHead({
      title: "מועדון לקוחות | באמונה שלמה",
      description: "הצטרפי למועדון הלקוחות של באמונה שלמה — הנחות בלעדיות, מדידה וירטואלית ומבצעים מיוחדים למשתמשות רשומות.",
      path: "/club",
    }),
  component: Club,
});
