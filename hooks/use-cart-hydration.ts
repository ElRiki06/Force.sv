import { useEffect } from "react";
import { useCartStore } from "@/stores/cart-store";

export function useCartHydration() {
  useEffect(() => {
    void useCartStore.persist.rehydrate();
  }, []);
}
