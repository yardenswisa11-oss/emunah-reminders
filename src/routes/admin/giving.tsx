import { createFileRoute } from "@tanstack/react-router";
import AdminGiving from "@/pages/AdminGiving";

export const Route = createFileRoute("/admin/giving")({
  head: () => ({ meta: [{ title: "ניהול | באמונה שלמה" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: AdminGiving,
});
