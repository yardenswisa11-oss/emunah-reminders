// Local cart store — items live in localStorage. Checkout happens on the
// in-app /checkout page, which sends the order to the place-order server function.

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { toast } from "sonner";
import { metaTrack } from "@/lib/metaPixel";
import { trackAffiliateAddToCart } from "@/lib/affiliate";
import { trackGoogleAdsAddToCart } from "@/lib/googleAds";
import { trackGoogleAnalyticsAddToCart } from "@/lib/googleAnalytics";
import { getCartUnitPrice } from "@/lib/promo";
import { ShopifyProduct } from "@/lib/shopify";

export interface CartItem {
  lineId: string | null; // kept for backward compatibility with old persisted state
  product: ShopifyProduct;
  variantId: string;
  variantTitle: string;
  price: { amount: string; currencyCode: string };
  quantity: number;
  selectedOptions: Array<{ name: string; value: string }>;
}

interface CartStore {
  items: CartItem[];
  cartId: string | null;
  checkoutUrl: string | null;
  isLoading: boolean;
  isSyncing: boolean;
  addItem: (item: Omit<CartItem, "lineId">) => Promise<boolean>;
  updateQuantity: (variantId: string, quantity: number) => Promise<void>;
  removeItem: (variantId: string) => Promise<void>;
  clearCart: () => void;
  syncCart: () => Promise<void>;
  getCheckoutUrl: () => string | null;
}

// Read the current stock for a variant from the product snapshot stored on
// the cart item. Falls back to Infinity when the info is missing so old
// persisted items don't get blocked.
const getVariantStock = (
  product: ShopifyProduct,
  variantId: string
): number => {
  const v = product?.node?.variants?.edges?.find(
    (e: any) => e.node.id === variantId
  )?.node as any;
  if (!v) return Infinity;
  if (typeof v.quantityAvailable === "number") return v.quantityAvailable;
  return v.availableForSale ? Infinity : 0;
};

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      cartId: null,
      checkoutUrl: "/checkout",
      isLoading: false,
      isSyncing: false,

      addItem: async (item) => {
        const { items } = get();
        const stock = getVariantStock(item.product, item.variantId);
        const existing = items.find((i) => i.variantId === item.variantId);
        const currentQty = existing?.quantity ?? 0;
        const desired = currentQty + item.quantity;

        if (stock <= 0) {
          toast.error("המוצר אזל מהמלאי", { position: "top-center" });
          return false;
        }
        if (desired > stock) {
          const canAdd = Math.max(0, stock - currentQty);
          if (canAdd === 0) {
            toast.error(`נותרו ${stock} יחידות במלאי — כבר בעגלה`, {
              position: "top-center",
            });
            return false;
          }
          toast.warning(`נותרו רק ${stock} יחידות במלאי`, {
            position: "top-center",
          });
          if (existing) {
            set({
              items: items.map((i) =>
                i.variantId === item.variantId ? { ...i, quantity: stock } : i
              ),
            });
          } else {
            set({ items: [...items, { ...item, quantity: stock, lineId: null }] });
          }
          return false;
        }

        if (existing) {
          set({
            items: items.map((i) =>
              i.variantId === item.variantId
                ? { ...i, quantity: desired }
                : i
            ),
          });
        } else {
          set({ items: [...items, { ...item, lineId: null }] });
        }
        const unitPrice = getCartUnitPrice({ ...item, lineId: null }).now;
        metaTrack("AddToCart", {
          content_ids: [item.product.node.id],
          content_type: "product",
          content_name: item.product.node.title,
          value: Math.round(unitPrice * item.quantity * 100) / 100,
          currency: "ILS",
          num_items: item.quantity,
        });
        trackAffiliateAddToCart();
        void trackGoogleAdsAddToCart().catch(() => {});
        void trackGoogleAnalyticsAddToCart({
          id: item.product.node.id,
          name: item.product.node.title,
          variant: item.variantTitle,
          unitPrice,
          quantity: item.quantity,
        }).catch(() => {});
        return true;
      },

      updateQuantity: async (variantId, quantity) => {
        if (quantity <= 0) {
          await get().removeItem(variantId);
          return;
        }
        const item = get().items.find((i) => i.variantId === variantId);
        if (item) {
          const stock = getVariantStock(item.product, variantId);
          if (quantity > stock) {
            toast.warning(`נותרו רק ${stock} יחידות במלאי`, {
              position: "top-center",
            });
            quantity = stock;
            if (quantity <= 0) {
              await get().removeItem(variantId);
              return;
            }
          }
        }
        set({
          items: get().items.map((i) =>
            i.variantId === variantId ? { ...i, quantity } : i
          ),
        });
      },

      removeItem: async (variantId) => {
        set({ items: get().items.filter((i) => i.variantId !== variantId) });
      },

      clearCart: () => set({ items: [], cartId: null }),
      getCheckoutUrl: () => "/checkout",

      syncCart: async () => {
        /* no-op for local cart */
      },
    }),
    {
      name: "shop-cart-local",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ items: s.items }),
    }
  )
);

