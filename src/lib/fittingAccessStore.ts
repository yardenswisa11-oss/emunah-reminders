import { create } from "zustand";
import { z } from "zod";

// This stores a promotion-entry email, never an auth session or customer details.
export const fittingEmailSchema = z.string().trim().toLowerCase().email().max(255);
const STORAGE_KEY = "shop-fitting-email";
type FittingAccess = {
  email: string | null;
  hydrated: boolean;
  hydrate: () => void;
  enter: (email: string) => void;
  leave: () => void;
};
export const useFittingAccessStore = create<FittingAccess>((set, get) => ({
  email: null,
  hydrated: false,
  hydrate: () => {
    if (get().hydrated) return;
    let email: string | null = null;
    try {
      const parsed = fittingEmailSchema.safeParse(sessionStorage.getItem(STORAGE_KEY));
      if (parsed.success) email = parsed.data;
    } catch { /* Entry still works when storage is unavailable. */ }
    set({ email, hydrated: true });
  },
  enter: (email) => {
    const normalized = fittingEmailSchema.parse(email);
    try { sessionStorage.setItem(STORAGE_KEY, normalized); } catch { /* Session-only memory fallback. */ }
    set({ email: normalized, hydrated: true });
  },
  leave: () => {
    try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* No persisted entry. */ }
    set({ email: null, hydrated: true });
  },
}));