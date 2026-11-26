import { createFileRoute } from "@tanstack/react-router";
import AdminAffiliates from "@/pages/AdminAffiliates";

export const Route = createFileRoute("/admin/affiliates")({
  head: () => ({ meta: [{ title: "משפיעניות ושיווק שותפים | ניהול" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: AdminAffiliates,
});
