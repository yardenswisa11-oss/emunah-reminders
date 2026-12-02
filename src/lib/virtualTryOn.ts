import { z } from "zod";

export const TYING_STYLES = [
  { key: "model", label: "כמו הדוגמנית", desc: "בדיוק אותה קשירה כמו בתמונת המוצר" },
  { key: "classic", label: "קלאסי", desc: "כיסוי מסורתי וצנוע, קשירה אחורית נקייה" },
  { key: "turban", label: "טורבן", desc: "ליפוף הדוק בסגנון טורבן אלגנטי" },
  { key: "bow", label: "פפיון", desc: "קשר פפיון מעוצב בצד או למעלה" },
  { key: "volume", label: "נפח / וליום", desc: "כיסוי עם נפח גבוה ותפוח מאחור" },
  { key: "tails", label: "זנבות נופלים", desc: "קצוות ארוכים נופלים על הכתפיים" },
  { key: "side-knot", label: "קשר צד", desc: "קשר רומנטי בצד הראש" },
] as const;

export type TyingKey = (typeof TYING_STYLES)[number]["key"];
export const MAX_TRYON_BYTES = 4 * 1024 * 1024;
export const publicTryOnSchema = z.object({
  userImage: z.string().max(Math.ceil(MAX_TRYON_BYTES / 3) * 4 + 100)
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/, "יש להעלות תמונת JPG, PNG או WEBP.")
    .refine((value) => {
      const encoded = value.slice(value.indexOf(",") + 1);
      return encoded.length * 3 / 4 - (encoded.endsWith("==") ? 2 : encoded.endsWith("=") ? 1 : 0) <= MAX_TRYON_BYTES;
    }, "התמונה גדולה מדי, עד 4MB"),
  productId: z.string().uuid(),
  tyingStyle: z.enum(["model", "classic", "turban", "bow", "volume", "tails", "side-knot"]),
}).strict();
export type PublicTryOnInput = z.infer<typeof publicTryOnSchema>;

export function tryOnDay(now: Date): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export type FittingProduct = { title: string; categories: string[]; image: string };
export type FittingResult = { image: string; recommendation: string; remaining: number };
export type FittingServices = {
  findProduct: (id: string) => Promise<FittingProduct | null>;
  reserve: () => Promise<boolean>;
  generate: (input: PublicTryOnInput, product: FittingProduct) => Promise<FittingResult>;
};

// Public fitting is independent of accounts, mailing consent and membership.
export async function runPublicTryOn(input: PublicTryOnInput, services: FittingServices): Promise<FittingResult> {
  const product = await services.findProduct(input.productId);
  if (!product) throw new Error("המטפחת לא זמינה למדידה כרגע. בחרי מטפחת אחרת.");
  if (!await services.reserve()) throw new Error("המדידה היומית בחיבור הזה כבר נוצלה. נסי שוב מחר 🌙");
  return services.generate(input, product);
}