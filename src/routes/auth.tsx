import { createFileRoute } from "@tanstack/react-router";
import Auth from "@/pages/Auth";
import Club from "@/pages/Club";
import { useSearchParams } from "@/lib/router-compat";

function AuthPage() {
  const [search] = useSearchParams();
  return search.get("redirect") === "/club" ? <Club /> : <Auth />;
}

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "כניסה לחשבון | באמונה שלמה" },
    { name: "description", content: "כניסה לחשבון באמונה שלמה." },
    { property: "og:title", content: "כניסה לחשבון | באמונה שלמה" },
    { property: "og:description", content: "כניסה לחשבון באמונה שלמה." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: AuthPage,
});
