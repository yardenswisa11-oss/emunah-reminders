// The photo saved with an order line: the photo linked to the chosen color,
// and the product's main photo only when that color has none of its own.
// Mirrors the cart's rule (getVariantImageUrl in src/lib/shopify.ts).
export type OrderPhoto = { url: string; position: number; alt_text?: string | null }
export type OrderVariant = { title?: string | null; options?: Array<{ name: string; value: string }> | null }

export function orderLinePhotoUrl(photos: OrderPhoto[] | null | undefined, variant: OrderVariant | null | undefined): string | null {
  const sorted = [...(photos ?? [])].sort((a, b) => a.position - b.position)
  const main = sorted[0]?.url ?? null
  if (!variant) return main
  const options = Array.isArray(variant.options) ? variant.options : []
  const linked = options.find((o) => o.name === '_image')?.value
  if (linked !== undefined && linked !== '') {
    const index = parseInt(String(linked), 10)
    const photo = Number.isNaN(index) ? undefined : sorted[index]
    if (photo) return photo.url
  }
  const color = options.find((o) => o.name === 'צבע')?.value?.toLowerCase()
  const title = (variant.title ?? '').trim().toLowerCase()
  const named = sorted.find((photo) => {
    const alt = (photo.alt_text ?? '').toLowerCase()
    if (!alt) return false
    return Boolean((color && alt.includes(color)) || (title && title !== 'default' && alt.includes(title)))
  })
  return named?.url ?? main
}
