import { describe, it, expect } from "vitest";
import { mockOrderService } from "@/services/orders/order-service";
import { demoContact } from "@/data/order-locations";
import { productRepository } from "@/services/catalog/product-repository";
describe('local order request',()=>{
 const product=productRepository.getProducts()[0];const variant=product.variants.find(v=>v.available)!;const item={productId:product.id,variantId:variant.id,quantity:2};
 it('recalculates prices and returns a demo snapshot without contact data',async()=>{const result=await mockOrderService.submitOrderRequest({details:demoContact,items:[item]});expect(result.subtotalCents).toBe(product.priceCents*2);expect(result.id).toMatch(/^DEMO-/);expect(JSON.stringify(result)).not.toContain(demoContact.email)});
 it('rejects empty, invalid, duplicate and oversized selections',async()=>{for(const items of [[],[{...item,quantity:100}],[{...item,variantId:'invalid'}],[item,item]])await expect(mockOrderService.submitOrderRequest({details:demoContact,items})).rejects.toBeDefined()});
 it('rejects invalid emails and mismatched locations',async()=>{for(const details of [{...demoContact,email:'invalid'},{...demoContact,municipality:'invalid'}])await expect(mockOrderService.submitOrderRequest({details,items:[item]})).rejects.toBeDefined()});
});

