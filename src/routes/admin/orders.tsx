import { createFileRoute } from "@tanstack/react-router";
import AdminOrders from "@/pages/AdminOrders";

export const Route = createFileRoute("/admin/orders")({
  head: () => ({ meta: [{ title: "ניהול | באמונה שלמה" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: AdminOrders,
});
