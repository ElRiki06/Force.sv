import { describe, it, expect } from 'vitest';
import { addressInput } from '@/features/customer/contracts';
import { mergeDraftLine, validateDraftItems } from '@/features/order/editor-domain';
import { productRepository } from '@/services/catalog/product-repository';
import { demoLocations } from '@/data/order-locations';

describe('guided checkout draft', () => {
  const p = productRepository.getProducts()[0];
  const line = { productId:p.id, variantId:p.variants.find(v=>v.available)!.id, quantity:1 };
  it('explains empty address fields in Spanish', () => {
    const result=addressInput.safeParse({label:'',department:'',municipality:'',address:'',notes:null,is_default:false});
    expect(result.success).toBe(false);
    if(!result.success) expect(result.error.issues.map(i=>i.message).join(' ')).not.toMatch(/Too small|expected|string/);
  });
  it('combines duplicate variants without losing quantities',()=>expect(mergeDraftLine([line],{...line,quantity:2})).toEqual([{...line,quantity:3}]));
  it('rejects overflow instead of silently clipping',()=>expect(()=>mergeDraftLine([{...line,quantity:99}],line)).toThrow());
  it('does not permit saving an empty or unavailable selection',()=>{
    expect(()=>validateDraftItems([])).toThrow();
    expect(()=>validateDraftItems([{...line,variantId:'missing'}])).toThrow();
  });
  it('never offsets an invalid added quantity with an existing line',()=>expect(()=>mergeDraftLine([{...line,quantity:5}],{...line,quantity:-1})).toThrow());
  it('offers 14 departments and 44 municipalities without duplicates',()=>{expect(Object.keys(demoLocations)).toHaveLength(14);const municipalities=Object.values(demoLocations).flat();expect(municipalities).toHaveLength(44);expect(new Set(municipalities).size).toBe(44);});
});
