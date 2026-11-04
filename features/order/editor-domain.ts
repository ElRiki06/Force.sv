import type { CartItem } from '@/types/cart';
import { resolveCartItem } from '@/features/cart/cart-domain';

export function validateDraftItems(items: readonly CartItem[]): CartItem[] {
  if (!items.length) throw new Error('Añade al menos un artículo para continuar.');
  if (items.length > 50) throw new Error('Tu selección puede incluir hasta 50 variantes.');
  for (const item of items) {
    if (!resolveCartItem(item) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99)
      throw new Error('Revisa las variantes y elige entre 1 y 99 pares por variante.');
  }
  const combined:CartItem[]=[];
  for(const item of items){
    const existing=combined.find(i=>i.variantId===item.variantId);
    if(existing){existing.quantity+=item.quantity;if(existing.quantity>99)throw new Error('Esta variante supera los 99 pares. Ajusta la cantidad antes de continuar.');}
    else combined.push({...item});
  }
  return combined;
}
export function mergeDraftLine(items: readonly CartItem[], added: CartItem): CartItem[] {
  validateDraftItems([added]);
  const existing = items.find(i=>i.variantId===added.variantId);
  return validateDraftItems(existing ? items.map(i=>i.variantId===added.variantId ? {...i,quantity:i.quantity+added.quantity} : i) : [...items,added]);
}
export function cartFingerprint(items: readonly CartItem[]) {
  return JSON.stringify(items.map(i=>({...i})).sort((a,b)=>a.variantId.localeCompare(b.variantId)));
}
