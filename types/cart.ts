export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}
export interface CartState {
  items: readonly CartItem[];
  addItem: (productId: string, variantId: string) => boolean;
  setQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
}
