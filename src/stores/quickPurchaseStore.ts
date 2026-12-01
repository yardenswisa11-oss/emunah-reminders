import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CartItem } from "./cartStore";
import { prepareProductPurchase } from "@/lib/productPurchase";

export const useQuickPurchaseStore = create<{
  items: CartItem[];
  start: (item: Omit<CartItem, "lineId">) => void;
  clear: () => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
}>()(persist((set, get) => ({
  items: [],
  start: (item) => set({ items: [{ ...item, lineId: null }] }),
  clear: () => set({ items: [] }),
  removeItem: (id) => set({ items: get().items.filter((item) => item.variantId !== id) }),
  updateQuantity: (id, quantity) => {
    if (quantity <= 0) { get().removeItem(id); return; }
    set({ items: get().items.map((item) => {
      if (item.variantId !== id) return item;
      const next = prepareProductPurchase(item.product, id, quantity);
      return next ? { ...next, lineId: null } : item;
    }) });
  },
}), { name: "shop-quick-purchase", storage: createJSONStorage(() => sessionStorage), skipHydration: true, partialize: (state) => ({ items: state.items }) }));