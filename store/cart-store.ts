import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { MenuItem } from "@/types/menu";

export const MAX_ITEM_QTY = 10;

export type CartLine = {
  itemId: string;
  name: string;
  priceCents: number;
  qty: number;
};

export type AddedPop = {
  name: string;
  qty: number;
  nonce: number;
};

type AddResult = { added: true; qty: number } | { added: false; reason: "max" };

type CartState = {
  restaurantId: string | null;
  tableId: string | null;
  couponCode: string;
  lines: CartLine[];
  lastAdded: AddedPop | null;
  setContext: (restaurantId: string, tableId: string) => void;
  setCouponCode: (code: string) => void;
  addItem: (item: Pick<MenuItem, "id" | "name" | "priceCents">) => AddResult;
  decItem: (itemId: string) => void;
  removeItem: (itemId: string) => void;
  clearLastAdded: () => void;
  replaceLines: (lines: CartLine[]) => void;
  clear: () => void;
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      restaurantId: null,
      tableId: null,
      couponCode: "",
      lines: [],
      lastAdded: null,
      setContext: (restaurantId, tableId) =>
        set({ restaurantId, tableId }),
      setCouponCode: (couponCode) => set({ couponCode }),
      addItem: (item) => {
        const { lines } = get();
        const existing = lines.find((l) => l.itemId === item.id);
        if (existing && existing.qty >= MAX_ITEM_QTY) {
          return { added: false, reason: "max" };
        }
        const qty = existing ? existing.qty + 1 : 1;
        if (existing) {
          set({
            lines: lines.map((l) => (l.itemId === item.id ? { ...l, qty } : l)),
            lastAdded: { name: item.name, qty, nonce: Date.now() },
          });
        } else {
          set({
            lines: [
              ...lines,
              {
                itemId: item.id,
                name: item.name,
                priceCents: item.priceCents,
                qty: 1,
              },
            ],
            lastAdded: { name: item.name, qty: 1, nonce: Date.now() },
          });
        }
        return { added: true, qty };
      },
      decItem: (itemId) => {
        const { lines } = get();
        const line = lines.find((l) => l.itemId === itemId);
        if (!line) return;
        if (line.qty <= 1) {
          set({ lines: lines.filter((l) => l.itemId !== itemId) });
          return;
        }
        set({
          lines: lines.map((l) =>
            l.itemId === itemId ? { ...l, qty: l.qty - 1 } : l,
          ),
        });
      },
      removeItem: (itemId) =>
        set((s) => ({ lines: s.lines.filter((l) => l.itemId !== itemId) })),
      clearLastAdded: () => set({ lastAdded: null }),
      replaceLines: (lines) => set({ lines, couponCode: "", lastAdded: null }),
      clear: () =>
        set({
          couponCode: "",
          lines: [],
        }),
    }),
    {
      name: "qryte.cart",
      partialize: (s) => ({
        restaurantId: s.restaurantId,
        tableId: s.tableId,
        couponCode: s.couponCode,
        lines: s.lines,
      }),
    },
  ),
);

export function cartSubtotalCents(lines: CartLine[]) {
  return lines.reduce((sum, l) => sum + l.priceCents * l.qty, 0);
}

