export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}
export interface CartState {
  items: readonly CartItem[];
}
