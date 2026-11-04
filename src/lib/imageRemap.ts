// Keeps each variant's linked photo ("_image" option holds a photo index)
// pointing at the same photo after photos are reordered or removed.

export interface VariantOption {
  name: string;
  value: string;
}

export interface VariantWithOptions {
  options: VariantOption[];
}

/**
 * @param order order[newIndex] = oldIndex of the photo now at that slot.
 * Variants linked to a photo that no longer exists lose their link.
 */
export function remapVariantImages<T extends VariantWithOptions>(variants: T[], order: number[]): T[] {
  const oldToNew = new Map<number, number>();
  order.forEach((oldIdx, newIdx) => oldToNew.set(oldIdx, newIdx));
  return variants.map((v) => {
    const opt = v.options?.find((o) => o.name === "_image");
    if (!opt || opt.value === "") return v;
    const oldIdx = parseInt(opt.value, 10);
    const others = v.options.filter((o) => o.name !== "_image");
    const newIdx = isNaN(oldIdx) ? undefined : oldToNew.get(oldIdx);
    return {
      ...v,
      options: newIdx === undefined ? others : [...others, { name: "_image", value: String(newIdx) }],
    };
  });
}

/** Order array for moving photo `idx` to the front. */
export function orderMoveToFront(length: number, idx: number): number[] {
  const rest = Array.from({ length }, (_, i) => i).filter((i) => i !== idx);
  return [idx, ...rest];
}

/** Order array for swapping two photos. */
export function orderSwap(length: number, a: number, b: number): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  [arr[a], arr[b]] = [arr[b], arr[a]];
  return arr;
}

/** Order array for removing photo `idx`. */
export function orderRemove(length: number, idx: number): number[] {
  return Array.from({ length }, (_, i) => i).filter((i) => i !== idx);
}
