import { orderRequestSchema, type OrderRequest, type OrderConfirmation } from "@/features/order/order-schema";
import { cartSubtotal, resolveCartItem } from "@/features/cart/cart-domain";
export interface OrderService { submitOrderRequest(request: OrderRequest): Promise<OrderConfirmation> }
export const mockOrderService: OrderService = {
  async submitOrderRequest(input) {
    const request = orderRequestSchema.parse(input);
    const seen = new Set<string>();
    const lines = request.items.map(item => {
      const line = resolveCartItem(item);
      if (!line || seen.has(item.variantId)) throw new Error("Selección inválida. Revisa tu carrito.");
      seen.add(item.variantId);
      return { productId: item.productId, variantId: item.variantId, name: line.product.name, category: line.product.categoryName, color: line.color.name, size: line.variant.size, photo: line.color.photos[0].src, quantity: item.quantity, unitPriceCents: line.product.priceCents, subtotalCents: line.product.priceCents * item.quantity };
    });
    return { id: `DEMO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, simulated: true, lines, subtotalCents: cartSubtotal(request.items), shipping: "pending" };
  },
};
export const submitOrderRequest: OrderService["submitOrderRequest"] = request => mockOrderService.submitOrderRequest(request);
