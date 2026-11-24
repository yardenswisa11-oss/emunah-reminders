import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import GiftCard from "@/pages/GiftCard";

export const Route = createFileRoute("/gift-card")({
  head: () =>
    seoHead({
      title: "גיפטקארד | באמונה שלמה",
      description: "שובר מתנה לחנות המטפחות של באמונה שלמה — המתנה המושלמת לכל אישה. ניתן לרכוש בכל סכום ולשלוח ישירות למייל.",
      path: "/gift-card",
    }),
  component: GiftCard,
});
