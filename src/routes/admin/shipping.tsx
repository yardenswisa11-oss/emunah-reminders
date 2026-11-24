import { createFileRoute } from "@tanstack/react-router";
import AdminShipping from "@/pages/AdminShipping";

export const Route = createFileRoute("/admin/shipping")({
  head: () => ({ meta: [{ title: "ניהול | באמונה שלמה" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: AdminShipping,
});
