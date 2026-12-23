import { createFileRoute, useLocation } from "@tanstack/react-router";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/")({
  component: RootRedirect,
});

function RootRedirect() {
  const navigate = Route.useNavigate();
  const location = useLocation();

  useEffect(() => {
    const hash = window.location.hash;
    const isLegacyAppLink = Boolean(hash) || new URLSearchParams(window.location.search).has("parasha");
    void navigate({
      to: isLegacyAppLink ? "/app" : "/shop",
      search: location.search,
      hash: hash ? hash.slice(1) : undefined,
      replace: true,
    });
  }, [navigate, location.search]);

  return (
    <div className="min-h-screen flex items-center justify-center gap-2 bg-background text-foreground" role="status">
      <Loader2 className="h-6 w-6 animate-spin text-gold" aria-hidden="true" />
      <span>טוען…</span>
    </div>
  );
}
