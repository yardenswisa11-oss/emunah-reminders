import { createFileRoute } from "@tanstack/react-router";
import AdminCategories from "@/pages/AdminCategories";

export const Route = createFileRoute("/admin/categories")({
  head: () => ({ meta: [{ title: "ניהול | באמונה שלמה" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: AdminCategories,
});
