import {describe,it,expect} from 'vitest';
import { cancellationInput } from '@/lib/order-cancellation';
import { historicPhoto, cancellationExplanation } from '@/features/customer/history-domain';
import { confirmedOrder } from '../e2e/customer-fixtures';
import { orderEnvelope } from '@/features/customer/contracts';
import { product, variant } from '../e2e/customer-fixtures';

describe('history and cancellation boundaries',()=>{
 const snapshot=orderEnvelope.parse({data:confirmedOrder}).data;
 it('requires a reason and explanation for other',()=>{expect(cancellationInput.safeParse({reason:'other',comment:'  '}).success).toBe(false);expect(cancellationInput.safeParse({reason:'no_longer_needed',comment:null}).success).toBe(true);expect(cancellationInput.safeParse({reason:'other',comment:'a'.repeat(501)}).success).toBe(false);});
 it('does not invent photographs for unknown or mismatched snapshots',()=>{expect(historicPhoto({...confirmedOrder.items[0],product_id:'missing'})).toBeNull();expect(historicPhoto({...confirmedOrder.items[0],color:'not-the-colour'})).toBeNull();});
 it('uses a photograph only for the matching product, colour and size',()=>{const colour=product.colors.find(c=>c.id===variant.colorId)!;expect(historicPhoto({...confirmedOrder.items[0],color:colour.name,shoe_size:variant.size})).toEqual(colour.photos[0]);});
 it('explains payment and shipment restriction separately',()=>{expect(cancellationExplanation({...snapshot,payment_status:'verified'})).toContain('verificado');expect(cancellationExplanation({...snapshot,status:'shipped'})).toContain('enviada');});
});
