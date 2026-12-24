import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { shopPhotoPath } from "./shopPhotoCleanup";
import { cardPhotoPath, makeCardPhoto } from "./shopPhotoThumb";

const SIGNED_URL_EXPIRY = 60 * 60 * 24 * 365 * 50;
/** Stored photos above this are re-saved with the same rule new uploads get. */
export const HEAVY_PHOTO_BYTES = 600 * 1024;

type Progress = (done: number, total: number) => void;

/**
 * Gives every stored product photo a light card copy, and re-saves photos that
 * were stored far too heavy. Runs in the admin's browser; the old file is kept,
 * so links in past orders and saved carts keep working.
 */
export async function lightenShopPhotos(
  client: SupabaseClient<Database>,
  shrink: (file: File) => Promise<File>,
  onProgress: Progress,
): Promise<number> {
  const { data: rows, error } = await client
    .from("product_images")
    .select("id, url")
    .is("thumb_url", null)
    .order("id")
    .limit(1000);
  if (error || !rows || rows.length === 0) return 0;
  const bucket = client.storage.from("product-images");
  let done = 0;
  let saved = 0;
  onProgress(0, rows.length);

  const one = async (row: { id: string; url: string }) => {
    try {
      let path = shopPhotoPath(row.url);
      if (!path || path.startsWith("thumbs/")) return;
      const res = await fetch(row.url);
      if (!res.ok) return;
      let photo: Blob = await res.blob();
      let url = row.url;

      if (photo.size > HEAVY_PHOTO_BYTES) {
        const lighter = await shrink(new File([photo], "photo", { type: photo.type }));
        if (lighter.size < photo.size) {
          const newPath = `${crypto.randomUUID()}.jpg`;
          const up = await bucket.upload(newPath, lighter, { cacheControl: "31536000", upsert: false, contentType: lighter.type });
          const signed = up.error ? null : await bucket.createSignedUrl(newPath, SIGNED_URL_EXPIRY);
          if (signed?.data?.signedUrl) {
            url = signed.data.signedUrl;
            path = newPath;
            photo = lighter;
          }
        }
      }

      const small = await makeCardPhoto(photo);
      if (!small) return;
      const thumbPath = cardPhotoPath(path);
      const up = await bucket.upload(thumbPath, small, { cacheControl: "31536000", upsert: true, contentType: "image/webp" });
      if (up.error) return;
      const signed = await bucket.createSignedUrl(thumbPath, SIGNED_URL_EXPIRY);
      if (!signed.data?.signedUrl) return;
      const { error: saveError } = await client
        .from("product_images")
        .update({ url, thumb_url: signed.data.signedUrl })
        .eq("id", row.id);
      if (!saveError) saved++;
    } catch {
      // A photo that fails stays as it is and is tried again on the next visit.
    } finally {
      done++;
      onProgress(done, rows.length);
    }
  };

  for (let i = 0; i < rows.length; i += 4) {
    await Promise.all(rows.slice(i, i + 4).map(one));
  }
  return saved;
}
