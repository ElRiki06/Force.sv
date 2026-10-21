import { productRepository } from "@/services/catalog/product-repository";
import type { CartItem } from "@/types/cart";

export const MAX_CART_QUANTITY = 99;

export function resolveCartItem(item: CartItem) {
  const product = productRepository.getProductById(item.productId);
  const variant = product?.variants.find(
    (candidate) => candidate.id === item.variantId && candidate.available,
  );
  const color = product?.colors.find(
    (candidate) => candidate.id === variant?.colorId,
  );
  return product && variant && color
    ? { ...item, product, variant, color }
    : null;
}

export function sanitizeCart(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];
  const items: CartItem[] = [];
  for (const entry of value) {
    if (
      !entry ||
      typeof entry !== "object" ||
      !("productId" in entry) ||
      !("variantId" in entry) ||
      !("quantity" in entry)
    )
      continue;
    const { productId, variantId, quantity } = entry;
    if (
      typeof productId !== "string" ||
      typeof variantId !== "string" ||
      typeof quantity !== "number" ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1
    )
      continue;
    const item = {
      productId,
      variantId,
      quantity: Math.min(quantity, MAX_CART_QUANTITY),
    };
    if (!resolveCartItem(item)) continue;
    const existing = items.find(
      (candidate) =>
        candidate.productId === productId && candidate.variantId === variantId,
    );
    if (existing)
      existing.quantity = Math.min(
        MAX_CART_QUANTITY,
        existing.quantity + item.quantity,
      );
    else items.push(item);
  }
  return items;
}

export function cartSubtotal(items: readonly CartItem[]) {
  return sanitizeCart(items).reduce(
    (total, item) =>
      total + resolveCartItem(item)!.product.priceCents * item.quantity,
    0,
  );
}
