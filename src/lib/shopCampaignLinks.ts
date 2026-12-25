export type CampaignTarget = { key: string; label: string; path: string };

export const GOOGLE_SHOP_TARGETS: CampaignTarget[] = [
  { key: "scarves", label: "כל המטפחות", path: "/shop" },
  { key: "volume", label: "נפחים", path: "/shop/volume" },
  { key: "daily", label: "מטפחות יום", path: "/daily" },
];

export const PAID_SHOP_TARGETS: CampaignTarget[] = [
  { key: "evening-scarves", label: "מטפחות ערב", path: "/shop" },
  { key: "daily", label: "מטפחות יומיום", path: "/shop/daily" },
  { key: "volume", label: "בובואים / נפחים", path: "/shop/volume" },
];

const TARGET_BY_KEY = new Map([...GOOGLE_SHOP_TARGETS, ...PAID_SHOP_TARGETS].map((t) => [t.key, t]));

export function isEveningScarfProduct(types: readonly string[] | undefined): boolean {
  return types?.some((type) => ["מטפחות פרימיום", "מטפחות משולבות", "מטפחות בעיצוב מיוחד"].includes(type)) ?? false;
}

const SCARF_TYPES = ["מטפחות פרימיום", "מטפחות משולבות", "מטפחות בעיצוב מיוחד", "מטפחות יומיומיות", "לונגים", "מטפחות מרובעות"];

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
    // Combined scarves use the filtered product list; other targets have their own page.
    if (target.path === "/shop") {
      url.searchParams.set("cat", category);
      url.hash = "products";
    } else {
      url.searchParams.delete("cat");
      url.hash = "";
    }
  } else {
    url.searchParams.set("cat", category);
  }
  return url.toString();
}
