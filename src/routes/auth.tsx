import { createFileRoute } from "@tanstack/react-router";
import Auth from "@/pages/Auth";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "התחברות | באמונה שלמה" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Auth,
});
