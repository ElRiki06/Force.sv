export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}
export interface CartState {
  items: readonly CartItem[];
  confirmedIntents: readonly string[];
  addItem: (productId: string, variantId: string) => boolean;
  setQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  confirmItems: (items: readonly CartItem[], key: string) => void;
}
