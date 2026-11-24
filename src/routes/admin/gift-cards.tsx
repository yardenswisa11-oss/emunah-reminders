import { createFileRoute } from "@tanstack/react-router";
import AdminGiftCards from "@/pages/AdminGiftCards";

export const Route = createFileRoute("/admin/gift-cards")({
  head: () => ({ meta: [{ title: "ניהול | באמונה שלמה" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: AdminGiftCards,
});
