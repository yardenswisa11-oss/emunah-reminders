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
