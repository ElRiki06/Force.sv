"use client";
import { create } from "zustand";
import type { CartState } from "@/types/cart";

// Stage 2 exposes the read model. Catalog-validated mutations and versioned
// persistence belong to the cart stage, when actual variants are available.
export const useCartStore = create<CartState>()(() => ({ items: [] }));
export const selectCartQuantity = (state: CartState) =>
  state.items.reduce((total, item) => total + item.quantity, 0);
