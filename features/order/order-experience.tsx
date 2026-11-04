"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useCartStore } from "@/stores/cart-store";
import { cartSubtotal, resolveCartItem } from "@/features/cart/cart-domain";
import { formatMoney } from "@/lib/money";
import type { OrderLine } from "./order-schema";
import { CustomerGate, ProfileForm, useAddresses, addressFields } from "@/features/customer/account";
import { useCustomer } from "@/features/customer/customer-provider";
import { useCustomerApi, errorMessage } from "@/features/customer/api";
import { CustomerForm } from "@/features/customer/ui";
import { confirmAttempt } from "@/features/customer/confirm-attempt";
import { addressInput, addressEnvelope, orderEnvelope } from "@/features/customer/contracts";
import { makeIntent, parseIntent, parseReceipt, intentKey, reconcileIntent, type CheckoutIntent } from "@/features/customer/checkout-domain";
import { currentSession, useSession } from "@/lib/auth/session";
import { ApiError } from "@/lib/http";
import "./order.css";
import './editor.css';
import { CheckoutDialog } from './checkout-dialog';
import { OrderEditor } from './order-editor';
import { cartFingerprint } from './editor-domain';
import { addressesEnvelope, customerEnvelope } from '@/features/customer/contracts';
const subscribe = (callback: () => void) => useCartStore.persist.onFinishHydration(callback);
function Summary({ lines, subtotal }: { lines: readonly OrderLine[]; subtotal: number }) {
  return <><ul className="order-lines">{lines.map(line => <li key={line.variantId}><div className="order-photo"><Image src={line.photo} alt={`${line.name}, ${line.color}`} fill sizes="76px" /></div><div><h3>{line.name}</h3><p>{line.category}</p><p>{line.color} · Talla {line.size} · ×{line.quantity}</p><p>{formatMoney(line.unitPriceCents)} USD / par</p><strong>{formatMoney(line.subtotalCents)}</strong></div></li>)}</ul><dl className="order-totals"><div><dt>Subtotal</dt><dd>{formatMoney(subtotal)}</dd></div><div><dt>Envío</dt><dd>Pendiente de confirmar</dd></div></dl><p className="order-note">El costo del envío se confirmará al coordinar tu dirección de entrega.</p></>;
}
export function OrderExperience() {
  const hydrated=useSyncExternalStore(subscribe,()=>useCartStore.persist.hasHydrated(),()=>false);
  const items=useCartStore(s=>s.items);
  const reduced=useReducedMotion();
  if(!hydrated)return <div className="order-page" role="status">Preparando tu selección…</div>;
  return <div className="order-page customer-page"><nav aria-label="Progreso de tu pedido" className="order-progress"><span>01 · Mi selección</span><span aria-current="step">02 · Los detalles</span><span>03 · Solicitud recibida</span></nav><motion.header initial={{opacity:reduced?1:0}} animate={{opacity:1}}><p className="order-eyebrow">FORCÉ / Tu pedido, a tu manera</p><h1>Casi <i>tuyos.</i></h1><svg className="order-stroke" viewBox="0 0 500 65" aria-hidden="true"><path d="M2 50C110-30 145 110 265 30S430 10 498 38" fill="none" stroke="currentColor"/></svg></motion.header><p className="order-disclosure">Solicitud de pedido registrada. Nos pondremos en contacto contigo para verificar la dirección y formalizar la entrega.</p>{!items.length&&<p>Tu selección está vacía. <Link href="/catalogo/">Explorar colección</Link></p>}<CustomerGate next="/pedido/"><CustomerCheckout/></CustomerGate></div>;
}
function CustomerCheckout(){
  const {session}=useSession();const user=session!.user.id;const {customer,accept:acceptCustomer}=useCustomer();const api=useCustomerApi();const router=useRouter();
  const {addresses,error:addressError,reload,loading:addressLoading,message:addressMessage,add}=useAddresses();
  const [addingAddress,setAddingAddress]=useState(false);
  const [addressSaving,setAddressSaving]=useState(false);
  const deliveryHeading=useRef<HTMLHeadingElement>(null);
  const [savedMessage,setSavedMessage]=useState("");
  const [receipt,setReceipt]=useState<{id:string;reference:string;warning:string}|null>(null);
  const [checking,setChecking]=useState(false);
  const items=useCartStore(s=>s.items);
  const [selected,setSelected]=useState(()=>{try{return localStorage.getItem(`force-checkout-address:${user}`)??"";}catch{return "";}});
  const [screen,setScreen]=useState<'entry'|'editor'|'confirm'|null>(null);const review=screen==='confirm';
  const [busy,setBusy]=useState(false);const lock=useRef(false);const reviewed=useRef('');
  const snapshot=()=>JSON.stringify({items:cartFingerprint(useCartStore.getState().items),address:addresses?.find(a=>a.id===selected),profile:customer?.profile});
  const [error,setError]=useState("");const [canDiscard,setCanDiscard]=useState(false);
  const [pending,setPending]=useState<CheckoutIntent|null>(()=>{try{return parseIntent(localStorage.getItem(intentKey(user)),user);}catch{return null;}});
  const [knownReceipt]=useState(()=>{try{return parseReceipt(localStorage.getItem(`force-checkout-receipt:${user}`),pending?.body.idempotency_key);}catch{return null;}});
  const lines:OrderLine[]=items.flatMap(item=>{const line=resolveCartItem(item);return line?[{productId:item.productId,variantId:item.variantId,name:line.product.name,category:line.product.categoryName,color:line.color.name,size:line.variant.size,photo:line.color.photos[0].src,quantity:item.quantity,unitPriceCents:line.product.priceCents,subtotalCents:line.product.priceCents*item.quantity}]:[];});
  async function send(){
    if(lock.current)return;lock.current=true;setBusy(true);setError("");setCanDiscard(false);
    let firstSend=false;
    const run=async()=>{
      // The browser lock serializes creation and replay across tabs on this origin.
      if(currentSession().session?.user.id!==user)throw new ApiError(401,"http_401");
      const raw=localStorage.getItem(intentKey(user));
      if(!raw&&!pending){
        await useCartStore.persist.rehydrate();
        if(reviewed.current!==snapshot()){setScreen(null);throw new Error('La selección cambió. Revisa tu pedido antes de confirmar.');}
        const [freshAddresses,freshCustomer]=await Promise.all([api('/addresses',addressesEnvelope),api('/me',customerEnvelope)]);
        if(currentSession().session?.user.id!==user)throw new ApiError(401,'http_401');
        const address=freshAddresses.data.find(a=>a.id===selected);
        if(!address||JSON.stringify(address)!==JSON.stringify(addresses?.find(a=>a.id===selected))||JSON.stringify(freshCustomer.data.profile)!==JSON.stringify(customer?.profile)){
          setScreen(null);reload();acceptCustomer(freshCustomer.data);throw new Error('Tus datos cambiaron. Revisa el contacto y la dirección antes de confirmar.');
        }
        if(reviewed.current!==snapshot()){setScreen(null);throw new Error('La selección cambió. Revisa tu pedido antes de confirmar.');}
      }
      const stored=parseIntent(raw,user);
      if(raw&&!stored)throw new ApiError(409,"invalid_intent");
      firstSend=!stored&&!pending;
      const candidate=pending??makeIntent(user,selected,items,stored?.body.idempotency_key??crypto.randomUUID());
      const intent=reconcileIntent(pending,stored,candidate);
      localStorage.setItem(intentKey(user),JSON.stringify(intent));setPending(intent);
      const response=await confirmAttempt(intent,()=>api("/orders",orderEnvelope,{method:"POST",body:intent.body}),()=>{firstSend=false;setChecking(true);});
      if(currentSession().session?.user.id!==user)return;
      const confirmed={id:response.data.id,reference:response.data.reference,warning:""};
      setReceipt(confirmed);
      try{localStorage.setItem(`force-checkout-receipt:${user}`,JSON.stringify({key:intent.body.idempotency_key,id:confirmed.id}));}catch{confirmed.warning="No pudimos guardar el acceso local a tu solicitud. Puedes verla en Mis pedidos.";}
      try{
        await useCartStore.persist.rehydrate();
        if(currentSession().session?.user.id!==user)return;
        if(!useCartStore.persist.hasHydrated())throw new Error("cart_storage");
        useCartStore.getState().confirmItems(intent.body.items.map(i=>({productId:i.product_id,variantId:i.variant_id,quantity:i.quantity})),`${user}:${intent.body.idempotency_key}`);
      }catch{confirmed.warning="Tu solicitud fue registrada, pero no pudimos actualizar la bolsa en este navegador. Revisa Mis pedidos antes de volver a comprar estos artículos.";}
      if(currentSession().session?.user.id!==user)return;
      setReceipt({...confirmed});
      if(!confirmed.warning){try{router.replace(`/cuenta/pedidos/?id=${encodeURIComponent(confirmed.id)}`);}catch{setReceipt({...confirmed,warning:"No pudimos abrir la confirmación. Puedes consultar tu solicitud con el enlace siguiente."});}}

    };
    try{if(!navigator.locks)throw new ApiError(0,"locks_required");await navigator.locks.request(`force-checkout:${user}`,run);}catch(e){setScreen(null);setError(e instanceof ApiError?errorMessage(e):e instanceof Error?e.message:errorMessage(e));setCanDiscard(firstSend&&e instanceof ApiError&&e.status===422);}finally{lock.current=false;setBusy(false);setChecking(false);}
  }
  async function clearObserved(){
    if(lock.current||!pending)return;lock.current=true;setBusy(true);
    try{if(!navigator.locks)throw new ApiError(0,"locks_required");await navigator.locks.request(`force-checkout:${user}`,()=>{if(currentSession().session?.user.id!==user)throw new ApiError(401,"http_401");const stored=parseIntent(localStorage.getItem(intentKey(user)),user);reconcileIntent(pending,stored,pending);localStorage.removeItem(intentKey(user));setPending(null);setScreen(null);setError("");});}catch(e){setError(errorMessage(e));}finally{lock.current=false;setBusy(false);}
  }
  if(receipt)return <section><h2>Tu solicitud fue registrada</h2><p>{receipt.reference}</p>{receipt.warning&&<p role="status">{receipt.warning}</p>}<div className="customer-actions"><Link href={`/cuenta/pedidos/?id=${encodeURIComponent(receipt.id)}`}>Ver mi solicitud</Link><Link href="/cuenta/pedidos/">Mis pedidos</Link></div></section>;
  const completed=pending&&useCartStore.getState().confirmedIntents.includes(`${user}:${pending.body.idempotency_key}`);
  if(completed)return <section><h2>Tu intento anterior fue confirmado.</h2><p>Consulta su referencia en tu historial o comienza una nueva selección de forma explícita.</p><div className="customer-actions">{knownReceipt&&<Link href={`/cuenta/pedidos/?id=${encodeURIComponent(knownReceipt.id)}`}>Ver mi solicitud</Link>}<Link href="/cuenta/pedidos/">Mis pedidos</Link><button disabled={busy} onClick={()=>void clearObserved()}>Preparar una nueva solicitud</button></div>{error&&<p role="alert">{error}</p>}</section>;
  if(!customer?.profile_complete&&!pending)return <section><h2>Completemos tus detalles.</h2><ProfileForm/></section>;
  if(!items.length&&!pending)return null;
  return <div className="order-composition">
    {screen==='entry'&&<CheckoutDialog title="¿Quieres editar tu pedido?" onClose={()=>setScreen(null)}><div className="checkout-dialog-body"><p>Podrás ajustar tu selección, tus datos de contacto y la entrega. Tu pedido no se enviará mientras editas.</p></div><footer className="checkout-dialog-actions"><button className="customer-button" onClick={()=>setScreen(null)}>Seguir revisando</button><button className="order-primary" onClick={()=>setScreen('editor')}>Entrar a editar</button></footer></CheckoutDialog>}
    {screen==='editor'&&<OrderEditor user={user} customer={customer!} addresses={addresses??[]} selected={selected} onClose={()=>setScreen(null)} onSaved={(address,updated,notice)=>{add(address);setSelected(address.id);acceptCustomer(updated);try{localStorage.setItem(`force-checkout-address:${user}`,address.id);}catch{}setSavedMessage(notice??'Cambios guardados. Revisa tu pedido cuando estés lista.');setScreen(null);}}/>}
    {screen==='confirm'&&<CheckoutDialog title="¿Confirmamos tu selección?" onClose={()=>{if(!busy)setScreen(null);}}><div className="checkout-dialog-body"><Summary lines={lines} subtotal={cartSubtotal(items)}/><h3>Tu contacto</h3><p>{customer?.profile?.full_name}<br/>{customer?.profile?.phone}<br/>{customer?.email}</p><h3>Tu entrega</h3>{addresses?.filter(a=>a.id===selected).map(a=><p key={a.id}>{a.label}<br/>{a.address}<br/>{a.municipality}, {a.department}{a.notes&&<><br/>{a.notes}</>}</p>)}<p>Al confirmar, tu solicitud ingresará al atelier. Te contactaremos vía WhatsApp o llamada para afinar detalles y despacho.</p>{error&&<p role="alert">{error}</p>}{checking&&<p role="status">Estamos comprobando tu solicitud. No necesitas enviarla de nuevo.</p>}</div><footer className="checkout-dialog-actions"><button className="customer-button" disabled={busy} onClick={()=>setScreen(null)}>Cancelar</button><button className="customer-button" disabled={busy} onClick={()=>setScreen('entry')}>Editar pedido</button><button className="order-primary" disabled={busy} onClick={()=>void send()}>{busy?'Confirmando solicitud…':'Aceptar'}</button></footer></CheckoutDialog>}
    <section className="order-form-area">
    {pending?<section data-checkout-key={pending.body.idempotency_key}><h2>Resolvamos tu último intento.</h2><p>Conservamos el contenido original. Un reintento recuperará la misma solicitud si ya fue registrada.</p><p>{pending.body.items.reduce((n,i)=>n+i.quantity,0)} pares en el intento pendiente.</p><button className="order-primary" disabled={busy} onClick={()=>void send()}>{busy?"Consultando resultado…":"Comprobar mi solicitud"}</button>{canDiscard&&<button className="customer-button" onClick={()=>void clearObserved()}>Corregir datos del intento rechazado</button>}<Link href="/cuenta/pedidos/">Ver mis pedidos</Link></section>:<>
    <h2>Los detalles de tu pedido</h2><p>{customer?.profile?.full_name} · {customer?.profile?.phone}</p><p>{customer?.email}</p>
    <h2 ref={deliveryHeading} tabIndex={-1}>¿Dónde recibimos tu selección?</h2>
    {savedMessage&&<p role="status">{savedMessage}</p>}
    {addressError?<><p role="alert">{addressError}</p><button className="customer-button" onClick={reload}>Consultar direcciones</button></>:!addresses?<p role="status">Consultando direcciones…</p>:<fieldset><legend>Elige una dirección guardada</legend>{addresses.map(address=><div className="customer-destination" key={address.id}><label><input type="radio" name="delivery" value={address.id} checked={selected===address.id} disabled={review||busy} onChange={()=>{setSelected(address.id);try{localStorage.setItem(`force-checkout-address:${user}`,address.id);}catch{}}}/><span>{address.label}{address.is_default?" · Predeterminada":""}<br/>{address.address}<br/>{address.municipality}, {address.department}</span></label></div>)}{!addresses.length&&<p>Añade una dirección a tu cuenta para continuar.</p>}</fieldset>}
    <div className="customer-actions"><button className="customer-button" disabled={busy||review} onClick={()=>setAddingAddress(true)}>{addresses?.length?"Añadir otra dirección":"Añadir dirección"}</button><Link href="/cuenta/direcciones/">Gestionar mis direcciones</Link>{!!addresses?.length&&<button className="customer-button" disabled={addressLoading} onClick={reload}>{addressLoading?"Consultando…":"Volver a consultar"}</button>}</div>
    {addressMessage&&<p role="status">{addressMessage}</p>}
    {addingAddress&&<section><h3>Añadir dirección</h3><CustomerForm schema={addressInput} fields={addressFields} values={{is_default:false}} submit="Guardar dirección" onSave={async data=>{setAddressSaving(true);try{const result=await api("/addresses",addressEnvelope,{method:"POST",body:data});add(result.data);setSelected(result.data.id);try{localStorage.setItem(`force-checkout-address:${user}`,result.data.id);}catch{}setAddingAddress(false);setSavedMessage("Dirección guardada y seleccionada");deliveryHeading.current?.focus();}finally{setAddressSaving(false);}}}/><button className="customer-button" disabled={addressSaving} onClick={()=>setAddingAddress(false)}>Cancelar</button></section>}

    <button className="order-primary" disabled={busy||!selected||!addresses?.some(a=>a.id===selected)||!items.length||addingAddress} onClick={()=>{reviewed.current=snapshot();setScreen('confirm');}}>Revisar mi solicitud</button>
    </>}
    {checking&&<p role="status">Estamos comprobando tu solicitud. No necesitas enviarla de nuevo.</p>}
    {error&&<p role="alert">{error}</p>}
  </section><aside className="order-summary"><details open><summary>Mi selección · {formatMoney(cartSubtotal(items))} USD</summary><Summary lines={lines} subtotal={cartSubtotal(items)}/>{!pending&&<div className="order-edit"><h2>Tu pedido, a tu manera</h2><p>Ajusta tus artículos, contacto y dirección sin salir de aquí.</p><button className="customer-button" disabled={busy} onClick={()=>setScreen('entry')}>Editar pedido</button></div>}</details><p className="order-note">Los precios reflejan las tarifas vigentes del catálogo. Envío pendiente de confirmar según tu municipio.</p></aside></div>;
}
