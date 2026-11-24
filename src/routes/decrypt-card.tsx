import { createFileRoute } from "@tanstack/react-router";
import DecryptCard from "@/pages/DecryptCard";

export const Route = createFileRoute("/decrypt-card")({
  head: () => ({ meta: [{ title: "באמונה שלמה" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: DecryptCard,
});
