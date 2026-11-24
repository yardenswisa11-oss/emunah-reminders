import { createFileRoute } from "@tanstack/react-router";
import AdminUsers from "@/pages/AdminUsers";

export const Route = createFileRoute("/admin/users")({
  head: () => ({ meta: [{ title: "ניהול | באמונה שלמה" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: AdminUsers,
});
