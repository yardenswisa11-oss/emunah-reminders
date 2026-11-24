import { createFileRoute } from "@tanstack/react-router";
import ResetPassword from "@/pages/ResetPassword";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "איפוס סיסמה | באמונה שלמה" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: ResetPassword,
});
