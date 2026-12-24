// Small copies of product photos for cards and thumbnails: the full photo is
// only needed on the product page, so lists download a light copy instead.

export const CARD_PHOTO_WIDTH = 640;
const CARD_PHOTO_QUALITY = 0.78;

type CardPhotoSource = { url: string; thumbUrl?: string | null };

/** Where the small copy of a stored photo lives, next to the original. */
export function cardPhotoPath(path: string): string {
  return `thumbs/${path.replace(/\.\w+$/, "")}.webp`;
}

/** The light copy when one exists, otherwise the full photo. */
export function cardPhotoUrl(image: CardPhotoSource | null | undefined): string | undefined {
  return image?.thumbUrl || image?.url || undefined;
}

/** Makes the small copy in the browser; null means "use the full photo". */
export async function makeCardPhoto(file: Blob): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, CARD_PHOTO_WIDTH / bitmap.width);
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close?.();
    const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/webp", CARD_PHOTO_QUALITY));
    return blob && blob.type === "image/webp" ? blob : null;
  } catch {
    return null;
  }
}
