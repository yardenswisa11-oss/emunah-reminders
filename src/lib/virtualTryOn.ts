import { z } from "zod";
import { fittingEmailSchema } from "./fittingAccessStore";
import { hasClubMailboxProof } from "../../supabase/functions/_shared/clubMailboxProof";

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
export const clubTryOnSchema = publicTryOnSchema.extend({ email: fittingEmailSchema });
export type ClubTryOnInput = z.infer<typeof clubTryOnSchema>;

// Quota writes require a server-verified session for this exact code-verified mailbox.
export function requireFittingMailboxOwner(
  user: { id: string; email?: string; email_confirmed_at?: string } | null,
  claims: { sub?: string; email?: unknown; amr?: unknown } | null,
  email: string,
) {
  if (!hasClubMailboxProof(user, claims, email)) {
    throw new Error("יש לאמת את המייל בקוד לפני המדידה.");
  }
}

// The quota key remains an opaque hash of the normalized email, never an identity by itself.
export async function fittingQuotaKey(email: string): Promise<string> {
  const normalized = fittingEmailSchema.parse(email);
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`club-fitting-email:v1:${normalized}`));
  const hex = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function tryOnDay(now: Date): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

// Daily usage row states. A fitting counts only once the browser confirms the picture arrived,
// so a dropped connection leaves one retry instead of burning the day.
export const FITTING_STARTED = 0;
export const FITTING_DELIVERED = 1;
export const FITTING_RETRY = 2;
export type FittingQuotaStore = {
  /** Creates today's row as started; false when one already exists. */
  start: () => Promise<boolean>;
  /** Atomically turns an undelivered started row into the single retry. */
  claimRetry: () => Promise<boolean>;
};
export async function reserveFitting(store: FittingQuotaStore): Promise<"first" | "retry" | null> {
  if (await store.start()) return "first";
  return await store.claimRetry() ? "retry" : null;
}

/** Owner-only reset of one email's fitting for today; resolves false when nothing was used. */
export async function resetFittingAsAdmin(deps: { isAdmin: () => Promise<boolean>; clear: () => Promise<boolean> }): Promise<boolean> {
  if (!await deps.isAdmin()) throw new Error("אין הרשאה לאפס מדידות.");
  return deps.clear();
}

export type FittingProduct = { title: string; categories: string[]; image: string };
export type FittingResult = { image: string; recommendation: string; remaining: number };
export type FittingServices = {
  findProduct: (id: string) => Promise<FittingProduct | null>;
  reserve: () => Promise<boolean>;
  generate: (input: PublicTryOnInput, product: FittingProduct) => Promise<FittingResult>;
};

// The image pipeline remains independent of authentication; entry checks eligibility first.
export async function runPublicTryOn(input: PublicTryOnInput, services: FittingServices): Promise<FittingResult> {
  const product = await services.findProduct(input.productId);
  if (!product) throw new Error("המטפחת לא זמינה למדידה כרגע. בחרי מטפחת אחרת.");
  if (!await services.reserve()) throw new Error("המדידה היומית כבר נוצלה. נסי שוב מחר 🌙");
  return services.generate(input, product);
}

export async function runClubTryOn(input: ClubTryOnInput, services: FittingServices & {
  isEligible: (email: string) => Promise<boolean>;
}): Promise<FittingResult> {
  if (!await services.isEligible(input.email)) throw new Error("המדידה זמינה לחברות מועדון. הזיני מייל שרשום למועדון או הצטרפי בחינם.");
  return runPublicTryOn(input, services);
}