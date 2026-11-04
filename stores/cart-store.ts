"use client";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CartState } from "@/types/cart";
import { subtractConfirmed } from "@/features/customer/checkout-domain";
import {
  MAX_CART_QUANTITY,
  resolveCartItem,
  sanitizeCart,
} from "@/features/cart/cart-domain";

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      confirmedIntents: [],
      confirmItems(items, key) {
        if (get().confirmedIntents.includes(key)) return;
        set((state) => ({items: subtractConfirmed(state.items, items), confirmedIntents: [...state.confirmedIntents, key]}));
      },
      addItem(productId, variantId) {
        const next = { productId, variantId, quantity: 1 };
        if (!resolveCartItem(next)) return false;
        const existing = get().items.find(
          (item) => item.variantId === variantId,
        );
        if (existing && existing.quantity >= MAX_CART_QUANTITY) return false;
        set((state) => ({ items: sanitizeCart([...state.items, next]) }));
        return true;
      },
      setQuantity(variantId, quantity) {
        if (
          !Number.isSafeInteger(quantity) ||
          quantity < 1 ||
          quantity > MAX_CART_QUANTITY
        )
          return;
        set((state) => ({
          items: sanitizeCart(
            state.items.map((item) =>
              item.variantId === variantId ? { ...item, quantity } : item,
            ),
          ),
        }));
      },
      removeItem(variantId) {
        set((state) => ({
          items: state.items.filter((item) => item.variantId !== variantId),
        }));
      },
    }),
    {
      name: "force-cart",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({ items: state.items, confirmedIntents: state.confirmedIntents }),
      merge: (persisted, current) => ({
        ...current,
        confirmedIntents: persisted && typeof persisted === "object" && "confirmedIntents" in persisted && Array.isArray(persisted.confirmedIntents) ? persisted.confirmedIntents.filter((v): v is string => typeof v === "string" && /^[0-9a-f-]{36}:[0-9a-f-]{36}$/i.test(v)) : [],
        items: sanitizeCart(
          persisted && typeof persisted === "object" && "items" in persisted
            ? persisted.items
            : [],
        ),
      }),
    },
  ),
);
export const selectCartQuantity = (state: CartState) =>
  state.items.reduce((total, item) => total + item.quantity, 0);
