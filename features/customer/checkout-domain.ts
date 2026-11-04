import { z } from "zod";
import type { CartItem } from "@/types/cart";

const line = z.object({product_id:z.string().min(1),variant_id:z.string().min(1),quantity:z.number().int().min(1).max(99)}).strict();
const intentSchema = z.object({ user:z.uuid(),body:z.object({idempotency_key:z.uuid(),address_id:z.uuid(),items:z.array(line).min(1).max(50)}).strict() }).strict();
export type CheckoutIntent = z.infer<typeof intentSchema>;
export function makeIntent(user:string,address:string,items:readonly CartItem[],key:string):CheckoutIntent {
  return intentSchema.parse({user,body:{idempotency_key:key,address_id:address,items:items.map(i=>({product_id:i.productId,variant_id:i.variantId,quantity:i.quantity})).sort((a,b)=>`${a.product_id}/${a.variant_id}`.localeCompare(`${b.product_id}/${b.variant_id}`))}});
}
export function parseIntent(raw:string|null,user:string):CheckoutIntent|null {
  try { const parsed=intentSchema.safeParse(JSON.parse(raw ?? "null")); return parsed.success && parsed.data.user===user ? parsed.data : null; } catch {return null;}
}
export function subtractConfirmed(current:readonly CartItem[],confirmed:readonly CartItem[]):CartItem[] {
  return current.flatMap(i=>{const sent=confirmed.find(c=>c.productId===i.productId&&c.variantId===i.variantId); const quantity=i.quantity-(sent?.quantity??0);return quantity>0?[{...i,quantity}]:[];});
}
export function intentKey(user:string) { return `force-checkout-intent:${user}`; }
export function parseReceipt(raw:string|null,key:string|undefined):{key:string;id:string}|null{
  try{const parsed=z.object({key:z.uuid(),id:z.uuid()}).strict().safeParse(JSON.parse(raw??"null"));return parsed.success&&parsed.data.key===key?parsed.data:null;}catch{return null;}
}
export function reconcileIntent(observed:CheckoutIntent|null,stored:CheckoutIntent|null,candidate:CheckoutIntent):CheckoutIntent{
  if(observed&&JSON.stringify(observed)!==JSON.stringify(stored))throw new Error("checkout_changed");
  if(!observed&&stored&&JSON.stringify(candidate)!==JSON.stringify(stored))throw new Error("checkout_changed");
  return stored??candidate;
}
