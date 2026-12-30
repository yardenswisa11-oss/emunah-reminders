import { createFileRoute } from "@tanstack/react-router";
import AdminAffiliates from "@/pages/AdminAffiliates";

export const Route = createFileRoute("/admin/affiliates")({
  validateSearch: (search: Record<string, unknown>): { period?: string; from?: string; to?: string } => ({
    period: typeof search["period"] === "string" ? search["period"] : undefined,
    from: typeof search["from"] === "string" ? search["from"] : undefined,
    to: typeof search["to"] === "string" ? search["to"] : undefined,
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
  const { period, from, to } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <AdminAffiliates
      period={period}
      from={from}
      to={to}
      onPeriodChange={(nextPeriod, range) => {
        void navigate({
          to: ".",
          search: {
            period: nextPeriod === "all" ? undefined : nextPeriod,
            from: nextPeriod === "custom" ? range?.from : undefined,
            to: nextPeriod === "custom" ? range?.to : undefined,
          },
          replace: true,
        });
      }}
      onDateRangeChange={(range) => {
        void navigate({
          to: ".",
          search: { period: "custom", from: range.from, to: range.to },
          replace: true,
        });
      }}
    />
  );
}
