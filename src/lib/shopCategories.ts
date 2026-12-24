/**
 * The shop's fixed categories. Each one has its own page at /shop/<key>
 * (server-rendered, with its own title and description for Google).
 * `match` is the exact product type chosen in the admin dashboard.
 */
export type ShopCategory = {
  key: string;
  label: string;
  subtitle: string;
  match: readonly string[];
  seoTitle: string;
  seoDescription: string;
  intro: string;
};

/** Main category selection is shared by full and quick product saves. */
export const MAIN_PRODUCT_CATEGORIES: readonly string[] = [
  "מטפחות פרימיום", "מטפחות משולבות", "מטפחות בעיצוב מיוחד",
  "מטפחות יומיומיות", "לונגים", "מטפחות מרובעות", "נפחים", "סייל",
];
export function hasMainProductCategory(types: readonly string[]): boolean {
  return types.some((type) => MAIN_PRODUCT_CATEGORIES.includes(type));
}

export const SHOP_CATEGORIES: readonly ShopCategory[] = [
  {
    key: "evening",
    label: "מטפחות משולבות חגיגיות",
    subtitle: "אלגנטיות",
    match: ["מטפחות משולבות"],
    seoTitle: "מטפחות משולבות מעוצבות | באמונה שלמה",
    seoDescription:
      "מטפחות משולבות מעוצבות בעבודת יד — שילובי בדים, תחרה ועיטורים אלגנטיים. משלוח חינם מעל 450 ₪.",
    intro: "שילובי בדים, תחרה ועיטורים — מטפחות אלגנטיות שמכתירות אותך.",
  },
  {
    key: "special",
    label: "מטפחות בעיצוב מיוחד",
    subtitle: "ייחודיות",
    match: ["מטפחות בעיצוב מיוחד"],
    seoTitle: "מטפחות בעיצוב מיוחד | באמונה שלמה",
    seoDescription:
      "מטפחות בעיצוב מיוחד וייחודי בעבודת יד — דגמים שלא תמצאי בכל מקום. משלוח חינם מעל 450 ₪.",
    intro: "דגמים ייחודיים בעבודת יד, לאישה שאוהבת לבלוט בעדינות.",
  },
  {
    key: "premium",
    label: "מטפחות פרימיום וערב",
    subtitle: "יוקרה",
    match: ["מטפחות פרימיום"],
    seoTitle: "מטפחות פרימיום יוקרתיות | באמונה שלמה",
    seoDescription:
      "מטפחות פרימיום יוקרתיות — תחרה, פייטים ועיטורי זהב בעבודת יד. משלוח חינם מעל 450 ₪.",
    intro: "תחרה, פייטים ועיטורי זהב בעבודת יד — קולקציית היוקרה שלנו.",
  },
  {
    key: "daily",
    label: "מטפחות יומיום",
    subtitle: "לכל יום",
    match: ["מטפחות יומיומיות", "לונגים"],
    seoTitle: "מטפחות יומיום | באמונה שלמה",
    seoDescription: "מטפחות יומיום במגוון דגמים וצבעים — בחרי את המטפחת שלך בחנות באמונה שלמה.",
    intro: "מטפחות נוחות ויפות לכל יום.",
  },
  {
    key: "long",
    label: "לונגים",
    subtitle: "מטפחות ארוכות",
    match: ["לונגים"],
    seoTitle: "מטפחות לונגים | באמונה שלמה",
    seoDescription: "מטפחות לונגים במגוון דגמים וצבעים בחנות באמונה שלמה.",
    intro: "מטפחות ארוכות למגוון סגנונות קשירה.",
  },
  {
    key: "square",
    label: "מטפחות מרובעות",
    subtitle: "מגוון קשירות",
    match: ["מטפחות מרובעות"],
    seoTitle: "מטפחות מרובעות | באמונה שלמה",
    seoDescription: "מטפחות מרובעות במגוון דגמים וצבעים — בחרי את המטפחת שלך בחנות באמונה שלמה.",
    intro: "מטפחות מרובעות למגוון סגנונות קשירה.",
  },
  {
    key: "volume",
    label: "נפחים",
    subtitle: "וליום",
    match: ["נפחים"],
    seoTitle: "נפחים למטפחת | באמונה שלמה",
    seoDescription:
      "נפחים למטפחת — למראה מלא ומחמיא מתחת לכל מטפחת. משלוח חינם מעל 450 ₪.",
    intro: "נפחים למראה מלא ומחמיא מתחת לכל מטפחת.",
  },
];

export function findShopCategory(key: string | undefined): ShopCategory | undefined {
  return SHOP_CATEGORIES.find((c) => c.key === key);
}

/** A product belongs to a category only when its type matches exactly. */
export function productInCategory(
  types: readonly string[] | undefined,
  category: Pick<ShopCategory, "match">,
): boolean {
  return category.match.some((m) => types?.includes(m) ?? false);
}

export function shopCategoryPath(key: string): string {
  return `/shop/${key}`;
}

export function productInDailySelection(types: readonly string[] | undefined, shape?: string): boolean {
  const square = types?.includes("מטפחות מרובעות") ?? false;
  const long = (types?.some((type) => type === "מטפחות יומיומיות" || type === "לונגים") ?? false) && !square;
  if (shape === "long") return long;
  if (shape === "square") return square;
  return long || square;
}

/** Display labels only: checkout continues to use the shared pricing rules. */
export function categoryPromotionText(key: string, override?: string | null): string {
  if (override != null) return override.trim();
  if (["evening", "special", "premium"].includes(key)) return "20% הנחה";
  if (["daily", "long", "square"].includes(key)) return "2+1";
  return "";
}
