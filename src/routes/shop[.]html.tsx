import { createFileRoute, redirect } from "@tanstack/react-router";

// Old share links pointed at /shop.html
export const Route = createFileRoute("/shop.html")({
  beforeLoad: () => {
    throw redirect({ to: "/shop", replace: true });
  },
});
