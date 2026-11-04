import {expect, type BrowserContext, type Page} from "@playwright/test";
import {productRepository} from "../services/catalog/product-repository";

export const customerId="11111111-1111-4111-8111-111111111111";
export const addressId="22222222-2222-4222-8222-222222222222";
export const orderId="33333333-3333-4333-8333-333333333333";
export const customerUser={id:customerId,aud:"authenticated",role:"authenticated",email:"customer@example.test",email_confirmed_at:"2026-10-01T00:00:00Z",app_metadata:{},user_metadata:{},created_at:"2026-10-01T00:00:00Z"};
export function session(user=customerUser){const exp=Math.floor(Date.now()/1000)+3600;const encode=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString("base64url");return {access_token:`${encode({alg:"HS256",typ:"JWT"})}.${encode({sub:user.id,aud:"authenticated",role:"authenticated",exp})}.fixture`,refresh_token:"fixture-refresh",expires_in:3600,expires_at:exp,token_type:"bearer",user};}

// Use the application's login and installed SDK so other tabs receive the
// real SIGNED_IN event. A raw storage write alone does not emit that event.
export async function signInCustomer(page:Page, auth=session()) {
  await page.route('**/auth/v1/token**',route=>route.fulfill({json:auth}));
  await page.goto('/cuenta/ingresar/');
  await page.getByLabel('Correo electrónico',{exact:true}).fill(auth.user.email);
  await page.getByLabel('Contraseña',{exact:true}).fill('fixture-password-only');
  await page.getByRole('button',{name:'Ingresar a mi cuenta',exact:true}).click();
  await expect(page).toHaveURL(/\/cuenta\/$/);
}
export const profile={full_name:"Valeria Ejemplo",phone:"+50370000000",created_at:"2026-10-01T00:00:00Z",updated_at:"2026-10-01T00:00:00Z"};
export const savedAddress={id:addressId,label:"Casa",department:"San Salvador",municipality:"San Salvador Centro",address:"Dirección ficticia 123",notes:null,is_default:true,created_at:"2026-10-01T00:00:00Z",updated_at:"2026-10-01T00:00:00Z"};
export const product=productRepository.getProductById("ameli")!;
export const variant=product.variants.find(v=>v.available)!;
export const cartItem={productId:product.id,variantId:variant.id,quantity:1};
export const confirmedOrder={id:orderId,reference:"DEMO-FIXTURE-ONLY",is_demo:true,notice:"DEMO only",contact:{name:profile.full_name,email:customerUser.email,phone:profile.phone},delivery:{department:savedAddress.department,municipality:savedAddress.municipality,address:savedAddress.address,notes:null},currency:"USD",subtotal:"29.00",shipping:{status:"pending_confirmation",amount:null},status:"new",payment_status:"unverified",created_at:"2026-10-01T00:00:00Z",updated_at:"2026-10-01T00:00:00Z",items:[{id:"44444444-4444-4444-8444-444444444444",product_id:product.id,variant_id:variant.id,product_name:product.name,color:"Beige",shoe_size:"7",quantity:1,unit_price:"29.00",line_total:"29.00"}]};
export async function setupCustomer(context:BrowserContext,{authenticated=true,missingProfile=false,orderFailure=0}:{authenticated?:boolean;missingProfile?:boolean;orderFailure?:number}={}){
  const sent:Record<string,unknown>[]=[];let orders=0;let hasProfile=!missingProfile;let addresses=[savedAddress];
  await context.addInitScript(({auth,cart})=>{if(!sessionStorage.getItem("fixture-initialized")){if(auth)localStorage.setItem("force-studio-auth",JSON.stringify(auth));localStorage.setItem("force-cart",JSON.stringify({state:{items:[cart]},version:1}));sessionStorage.setItem("fixture-initialized","1");}},{auth:authenticated?session():null,cart:cartItem});
  await context.route("**/auth/v1/**",async route=>{
    const path=new URL(route.request().url()).pathname;
    if(path.endsWith("/logout"))return route.fulfill({status:204});
    if(path.endsWith("/user"))return route.fulfill({json:customerUser});
    if(path.endsWith("/signup"))return route.fulfill({json:{user:{...customerUser,email_confirmed_at:null},session:null}});
    if(path.endsWith("/recover")||path.endsWith("/resend"))return route.fulfill({json:{}});
    return route.fulfill({json:session()});
  });
  await context.route("**/api/v1/**",async route=>{
    const url=new URL(route.request().url());const path=url.pathname;const method=route.request().method();
    if(path.includes("/admin/"))return route.fulfill({status:403,json:{error:{code:"forbidden"}}});
    if(!path.includes("/customer/"))return route.abort();
    if(path.endsWith("/me")){if(method!=="GET")hasProfile=true;return route.fulfill({json:{data:{user_id:customerId,email:customerUser.email,email_verified:true,profile_complete:hasProfile,profile:hasProfile?profile:null}}});}
    if(path.endsWith("/addresses")){if(method==="POST"){addresses=[{...savedAddress,...route.request().postDataJSON()}];return route.fulfill({status:201,json:{data:addresses[0]}});}return route.fulfill({json:{data:addresses}});}
    if(path.includes("/addresses/")){if(method==="DELETE"){addresses=[];return route.fulfill({status:204});}addresses=[{...savedAddress,...route.request().postDataJSON()}];return route.fulfill({json:{data:addresses[0]}});}
    if(path.endsWith("/orders")&&method==="POST"){const body=route.request().postDataJSON();sent.push(body);orders++;if(orders===1&&orderFailure){if(orderFailure===599)return route.abort();return route.fulfill({status:orderFailure,json:{error:{code:`http_${orderFailure}`,fields:orderFailure===422?{items:["Selección no válida"]}:undefined}}});}return route.fulfill({status:orders===1?201:200,json:{data:confirmedOrder,meta:{is_demo:true,replayed:orders>1}}});}
    if(path.endsWith("/orders"))return route.fulfill({json:{data:[confirmedOrder],meta:{is_demo:true,page:Number(url.searchParams.get("page")??1),per_page:10,total:11,last_page:2}}});
    if(path.endsWith(`/orders/${orderId}`))return route.fulfill({json:{data:confirmedOrder}});
    return route.fulfill({status:404,json:{error:{code:"http_404"}}});
  });
  return {sent};
}
