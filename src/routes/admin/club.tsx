import { createFileRoute } from "@tanstack/react-router";
import AdminClub from "@/pages/AdminClub";

export const Route = createFileRoute("/admin/club")({
  head: () => ({ meta: [{ title: "ניהול | באמונה שלמה" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: AdminClub,
});
