import { describe, expect, it } from "vitest";
import { safeReturn, profileInput, addressInput, orderEnvelope } from "@/features/customer/contracts";
import { makeIntent, parseIntent, parseReceipt, subtractConfirmed, reconcileIntent } from "@/features/customer/checkout-domain";
import { useCartStore } from "@/stores/cart-store";

describe("customer boundaries", () => {
  it("only allows known boutique return destinations", () => {
    for (const path of ["https://evil.test", "//evil.test", "/admin", "/cuenta/callback?code=secret"]) expect(safeReturn(path)).toBe("/cuenta/");
    expect(safeReturn("/pedido/")).toBe("/pedido/");
  });
  it("matches Laravel profile and address limits", () => {
    expect(profileInput.safeParse({full_name:"Ana",phone:null}).success).toBe(true);
    expect(profileInput.safeParse({full_name:"Ana",phone:"70000000"}).success).toBe(false);
    expect(addressInput.safeParse({label:"Casa",department:"La Libertad",municipality:"Municipio escrito",address:"Casa 1",notes:null,is_default:false}).success).toBe(true);
  });
  it("rejects incomplete order confirmations", () => {
    expect(orderEnvelope.safeParse({data:{id:"order",reference:"DEMO"}}).success).toBe(false);
  });
});
describe("checkout recovery", () => {
  const user="11111111-1111-4111-8111-111111111111", address="22222222-2222-4222-8222-222222222222", key="33333333-3333-4333-8333-333333333333";
  const items=[{productId:"martina",variantId:"martina-beige-7",quantity:2}];
  it("stores only owner, address reference, items and stable key", () => {
    const intent=makeIntent(user,address,items,key);
    expect(intent.body).toEqual({idempotency_key:key,address_id:address,items:[{product_id:"martina",variant_id:"martina-beige-7",quantity:2}]});
    expect(parseIntent(JSON.stringify(intent),user)).toEqual(intent);
    expect(parseIntent(JSON.stringify(intent),"other")).toBeNull();
    expect(parseIntent("broken",user)).toBeNull();
  });
  it("preserves quantities added while the request was in flight", () => {
    expect(subtractConfirmed([{...items[0],quantity:5}],items)).toEqual([{...items[0],quantity:3}]);
    expect(subtractConfirmed(items,items)).toEqual([]);
  });
  it("commits cart subtraction and receipt together and only once",()=>{
    useCartStore.setState({items,confirmedIntents:[]});
    useCartStore.getState().confirmItems(items,`${user}:${key}`);
    useCartStore.setState({items});
    useCartStore.getState().confirmItems(items,`${user}:${key}`);
    expect(useCartStore.getState().items).toEqual(items);
    expect(useCartStore.getState().confirmedIntents).toEqual([`${user}:${key}`]);
    expect(JSON.parse(localStorage.getItem("force-cart")!).state).toEqual({items,confirmedIntents:[`${user}:${key}`]});
  });
  it("never substitutes an observed intent with another tab's new intent",()=>{
    const observed=makeIntent(user,address,items,key);
    const replacement=makeIntent(user,address,items,"44444444-4444-4444-8444-444444444444");
    expect(()=>reconcileIntent(observed,replacement,observed)).toThrow();
    expect(()=>reconcileIntent(observed,null,observed)).toThrow();
    expect(reconcileIntent(null,observed,observed)).toEqual(observed);
  });
  it("only restores a receipt bound to the current intention",()=>{const receipt={key,id:address};expect(parseReceipt(JSON.stringify(receipt),key)).toEqual(receipt);expect(parseReceipt(JSON.stringify(receipt),address)).toBeNull();expect(parseReceipt('{"id":"invalid"}',key)).toBeNull();});
});
