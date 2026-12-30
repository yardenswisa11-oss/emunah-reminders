export type AffiliatePeriod =
  "all" | "today" | "yesterday" | "7d" | "30d" | "90d" | "custom";
export type CustomDateRange = { from: string; to: string };

export const AFFILIATE_PERIODS: { value: AffiliatePeriod; label: string }[] = [
  { value: "all", label: "כל הזמן" },
  { value: "today", label: "היום" },
  { value: "yesterday", label: "אתמול" },
  { value: "7d", label: "7 ימים אחרונים" },
  { value: "30d", label: "30 ימים אחרונים" },
  { value: "90d", label: "90 ימים אחרונים" },
  { value: "custom", label: "טווח תאריכים" },
];

export const normalizeAffiliatePeriod = (value?: string): AffiliatePeriod =>
  AFFILIATE_PERIODS.find((period) => period.value === value)?.value ?? "all";

export const isIsoDate = (value?: string): value is string => {
  if (!value) return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

export const getYesterdayInIsrael = (now = new Date()): string => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  if (!year || !month || !day)
    throw new Error("Could not determine the Israel date");
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
};

export const getCustomDateRange = (
  from?: string,
  to?: string,
): CustomDateRange | null => {
  if (!isIsoDate(from) || !isIsoDate(to) || from > to) return null;
  return { from, to };
};

export const affiliateCustomRpcPeriod = (range: CustomDateRange): string =>
  `custom:${range.from}:${range.to}`;

export const formatAffiliateDate = (value: string): string =>
  new Date(`${value}T00:00:00Z`).toLocaleDateString("he-IL", {
    timeZone: "UTC",
  });
