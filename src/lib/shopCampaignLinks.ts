export const GOOGLE_SHOP_TARGETS = [
  { key: "scarves", label: "כל המטפחות" },
  { key: "volume", label: "נפחים" },
];

const SCARF_TYPES = ["מטפחות פרימיום", "מטפחות משולבות", "מטפחות בעיצוב מיוחד"];

export function isScarfProduct(types: readonly string[] | undefined): boolean {
  return types?.some((type) => SCARF_TYPES.includes(type)) ?? false;
}

export function shopCampaignLink(baseLink: string, category: string): string {
  const url = new URL(baseLink);
  const campaign = url.searchParams.get("utm_campaign");
  if (campaign) url.searchParams.set("utm_campaign", `${campaign}-${category}`);
  url.searchParams.set("utm_content", category);
  url.searchParams.set("cat", category);
  return url.toString();
}