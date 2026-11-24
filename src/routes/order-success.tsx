import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import OrderSuccess from "@/pages/OrderSuccess";

export const Route = createFileRoute("/order-success")({
  head: () =>
    seoHead({
      title: "ההזמנה התקבלה | באמונה שלמה",
      description: "תודה על ההזמנה בחנות המטפחות של באמונה שלמה.",
      path: "/order-success", noIndex: true,
    }),
  component: OrderSuccess,
});
