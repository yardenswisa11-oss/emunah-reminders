import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import Parasha from "@/pages/Parasha";

export const Route = createFileRoute("/parasha")({
  head: () =>
    seoHead({
      title: "פרשת השבוע | באמונה שלמה",
      description: "שיעור פרשת השבוע עם הרב מאיר אליהו — צפייה ישירה ורשימת תפוצה.",
      path: "/parasha",
    }),
  component: Parasha,
});
