import { createFileRoute } from "@tanstack/react-router";
import AdminAffiliates from "@/pages/AdminAffiliates";

export const Route = createFileRoute("/admin/affiliates")({
  validateSearch: (search: Record<string, unknown>): { period?: string } => ({
    period: typeof search["period"] === "string" ? search["period"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "משפיעניות ושיווק שותפים | ניהול" },
      { name: "description", content: "ניהול קישורי משפיעניות ושיווק שותפים וסינון הנתונים לפי תקופה." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "משפיעניות ושיווק שותפים | ניהול" },
      { property: "og:description", content: "ניהול קישורי משפיעניות ושיווק שותפים וסינון הנתונים לפי תקופה." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminAffiliatesRoute,
});

function AdminAffiliatesRoute() {
  const { period } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <AdminAffiliates
      period={period}
      onPeriodChange={(nextPeriod) => {
        void navigate({
          to: ".",
          search: { period: nextPeriod === "all" ? undefined : nextPeriod },
          replace: true,
        });
      }}
    />
  );
}
