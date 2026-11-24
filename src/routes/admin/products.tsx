import { createFileRoute } from "@tanstack/react-router";
import AdminProducts from "@/pages/AdminProducts";

export const Route = createFileRoute("/admin/products")({
  head: () => ({ meta: [{ title: "ניהול | באמונה שלמה" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: AdminProducts,
});
