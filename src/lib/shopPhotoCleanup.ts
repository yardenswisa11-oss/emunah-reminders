import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { cardPhotoPath } from "./shopPhotoThumb";

const MARKER = "/storage/v1/object/sign/product-images/";

/** Storage path of a shop photo link, or null when the link is not one of our stored photos. */
export function shopPhotoPath(url: string | null | undefined): string | null {
  if (!url) return null;
  const start = url.indexOf(MARKER);
  if (start < 0) return null;
  const raw = url.slice(start + MARKER.length).split("?")[0] ?? "";
  let path: string;
  try { path = decodeURIComponent(raw); } catch { return null; }
  // Wildcards and traversal are refused so the "still used" lookup can never under-match.
  if (!path || path.includes("..") || /[%\\,()*]/.test(path)) return null;
  return path;
}

/**
 * Deletes stored photos that no product, category or past order shows any more,
 * so a removed photo stops being reachable through its old long-lived link.
 * Any doubt (a failed lookup) keeps the photo.
 */
export async function removeUnusedShopPhotos(client: SupabaseClient<Database>, urls: (string | null | undefined)[]): Promise<string[]> {
  const paths = [...new Set(urls.map(shopPhotoPath).filter((p): p is string => p !== null))];
  const removable: string[] = [];
  for (const path of paths) {
    const pattern = `%${MARKER}${path}?%`;
    const [products, categories, orders] = await Promise.all([
      client.from("product_images").select("id", { count: "exact", head: true }).like("url", pattern),
      client.from("category_images").select("key", { count: "exact", head: true }).like("image_url", pattern),
      client.from("order_items").select("id", { count: "exact", head: true }).like("image_url", pattern),
    ]);
    const unused = [products, categories, orders].every((r) => !r.error && r.count === 0);
    if (unused) removable.push(path);
  }
  if (removable.length === 0) return [];
  // The small card copy goes together with its photo.
  const { error } = await client.storage.from("product-images").remove([...removable, ...removable.map(cardPhotoPath)]);
  if (error) { console.error("Removed shop photo cleanup failed", error.message); return []; }
  return removable;
}
