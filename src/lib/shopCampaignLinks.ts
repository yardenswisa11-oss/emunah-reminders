export type CampaignTarget = { key: string; label: string; path: string };

export const GOOGLE_SHOP_TARGETS: CampaignTarget[] = [
  { key: "scarves", label: "כל המטפחות", path: "/shop" },
  { key: "volume", label: "נפחים", path: "/shop" },
  { key: "daily", label: "מטפחות יום", path: "/daily" },
];

const TARGET_BY_KEY = new Map(GOOGLE_SHOP_TARGETS.map((t) => [t.key, t]));

const SCARF_TYPES = ["מטפחות פרימיום", "מטפחות משולבות", "מטפחות בעיצוב מיוחד"];

export function isScarfProduct(types: readonly string[] | undefined): boolean {
  return types?.some((type) => SCARF_TYPES.includes(type)) ?? false;
}

export function shopCampaignLink(baseLink: string, category: string): string {
  const url = new URL(baseLink);
  const target = TARGET_BY_KEY.get(category);
  const campaign = url.searchParams.get("utm_campaign");
  if (campaign) url.searchParams.set("utm_campaign", `${campaign}-${category}`);
  url.searchParams.set("utm_content", category);
  if (target) {
    url.pathname = target.path;
    // the shop filters by ?cat=; the everyday-scarves page is its own page
    if (target.path === "/shop") url.searchParams.set("cat", category);
  } else {
    url.searchParams.set("cat", category);
  }
  return url.toString();
}
