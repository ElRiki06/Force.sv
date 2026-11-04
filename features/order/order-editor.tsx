"use client";
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { productRepository } from '@/services/catalog/product-repository';
import { useCartStore } from '@/stores/cart-store';
import type { CartItem } from '@/types/cart';
import { cartSubtotal, resolveCartItem } from '@/features/cart/cart-domain';
import { formatMoney } from '@/lib/money';
import { AddressFields, addressDraftErrors, emptyAddress, type AddressDraft } from '@/features/customer/address-fields';
import { addressEnvelope, addressesEnvelope, customerEnvelope, phone, profileInput, type Address, type Customer } from '@/features/customer/contracts';
import { useCustomerApi, readErrorMessage } from '@/features/customer/api';
import { currentSession } from '@/lib/auth/session';
import { ApiError } from '@/lib/http';
import { cartFingerprint, mergeDraftLine, validateDraftItems } from './editor-domain';
import { intentKey } from '@/features/customer/checkout-domain';
import { CheckoutDialog } from './checkout-dialog';

type Props={user:string;customer:Customer;addresses:Address[];selected:string;onClose:()=>void;onSaved:(address:Address,customer:Customer,notice?:string)=>void};
const addressBody=(value:Address):AddressDraft=>({label:value.label,department:value.department,municipality:value.municipality,address:value.address,notes:value.notes,is_default:value.is_default});
export function OrderEditor({user,customer,addresses,selected,onClose,onSaved}:Props){
  const api=useCustomerApi();
  const [base,setBase]=useState(()=>cartFingerprint(useCartStore.getState().items));
  const [items,setItems]=useState<CartItem[]>(()=>useCartStore.getState().items.map(i=>({...i})));
  const [name,setName]=useState(customer.profile?.full_name??'');const [telephone,setTelephone]=useState(customer.profile?.phone??'');
  const [list,setList]=useState(addresses);const [addressId,setAddressId]=useState(selected);
  const initialAddress=addresses.find(a=>a.id===selected);
  const [destination,setDestination]=useState<AddressDraft>(initialAddress?addressBody(initialAddress):{...emptyAddress});
  const [addressMode,setAddressMode]=useState<'update'|'copy'|''>('');
  const [stage,setStage]=useState<'edit'|'exit'|'save'>('edit');
  const [error,setError]=useState('');const [errors,setErrors]=useState<Record<string,string>>({});const [busy,setBusy]=useState(false);
  const [uncertain,setUncertain]=useState(false);const [conflict,setConflict]=useState(false);
  const [progress,setProgress]=useState('');
  const [hasCheckpoint,setHasCheckpoint]=useState(false);
  const [contactSaved,setContactSaved]=useState(false);
  const [pendingColors,setPendingColors]=useState<Record<string,string>>({});
  const checkpoint=useRef<{address?:Address;customer?:Customer}>({});
  const lock=useRef(false);const editorRef=useRef<HTMLDivElement>(null);
  const products=productRepository.getProducts();const [productId,setProductId]=useState('');const [color,setColor]=useState('');const [variantId,setVariantId]=useState('');const [quantity,setQuantity]=useState(1);
  const product=products.find(p=>p.id===productId);const source=list.find(a=>a.id===addressId);
  const addressChanged=!source||JSON.stringify(addressBody(source))!==JSON.stringify(destination);
  const contactChanged=name!==customer.profile?.full_name||telephone!==customer.profile?.phone;
  const dirty=cartFingerprint(items)!==base||addressId!==selected||addressChanged||contactChanged;
  const frozen=busy||hasCheckpoint||uncertain;
  useEffect(()=>{
    if(!dirty)return;
    const before=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue='';};
    window.addEventListener('beforeunload',before);return()=>window.removeEventListener('beforeunload',before);
  },[dirty]);
  useEffect(()=>{
    const changed=()=>{if(cartFingerprint(useCartStore.getState().items)!==base)setConflict(true);};
    const stop=useCartStore.subscribe(changed);
    const storage=(event:StorageEvent)=>{if(event.key==='force-cart')void useCartStore.persist.rehydrate();};
    window.addEventListener('storage',storage);return()=>{stop();window.removeEventListener('storage',storage);};
  },[base]);
  const fail=(message:string)=>{setError(message);setStage('edit');};
  function validate(){
    if(Object.keys(pendingColors).length){fail('Elige una talla disponible para cada color antes de guardar.');return false;}
    const next=addressDraftErrors(destination);
    if(source&&source.department===destination.department&&source.municipality===destination.municipality){delete next.department;delete next.municipality;}
    if(!addressChanged){for(const key of Object.keys(next))delete next[key];}
    const profile=profileInput.safeParse({full_name:name,phone:telephone});
    if(!profile.success)for(const issue of profile.error.issues)next[String(issue.path[0])]??=issue.message;
    if(!telephone)next.phone='Incluye un teléfono de contacto para preparar tu pedido.';
    else if(!phone.safeParse(telephone).success)next.phone='Incluye el código de país, por ejemplo +50370000000.';
    setErrors(next);
    if(Object.keys(next).length){setStage('edit');setError('Revisa los campos señalados.');requestAnimationFrame(()=>editorRef.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus());return false;}
    try{validateDraftItems(items);}catch(e){fail((e as Error).message);requestAnimationFrame(()=>editorRef.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus());return false;}
    if(source&&addressChanged&&!addressMode){fail('Elige si actualizamos esta dirección o la guardamos como una nueva.');return false;}
    return true;
  }
  async function save(){
    if(lock.current||uncertain||!validate())return;
    if(currentSession().session?.user.id!==user){fail('Tu cuenta cambió. Vuelve a revisar tu pedido.');return;}
    if(cartFingerprint(useCartStore.getState().items)!==base){setConflict(true);fail('La bolsa cambió en otra pestaña. Recarga la selección antes de guardar.');return;}
    lock.current=true;setBusy(true);setError('');
    try{
      if(!navigator.locks)throw new Error('Utiliza un navegador actualizado para guardar tu selección de forma segura.');
      await navigator.locks.request(`force-checkout:${user}`,async()=>{
      await useCartStore.persist.rehydrate();
      if(currentSession().session?.user.id!==user)throw new ApiError(401,'http_401');
      if(localStorage.getItem(intentKey(user)))throw new Error('Hay un intento pendiente en otra pestaña. Sal del editor y comprueba tu solicitud antes de editar.');
      if(cartFingerprint(useCartStore.getState().items)!==base){setConflict(true);throw new Error('La bolsa cambió. Recarga la selección antes de guardar.');}
      let address=checkpoint.current.address??source;
      if(addressChanged&&!checkpoint.current.address){
        const body={...destination};
        try{
          const result=await api(source&&addressMode==='update'?`/addresses/${source.id}`:'/addresses',addressEnvelope,{method:source&&addressMode==='update'?'PATCH':'POST',body});
          address=result.data;checkpoint.current.address=address;setHasCheckpoint(true);setProgress('Tu dirección ya se guardó.');
        }catch(e){
          if(e instanceof ApiError&&(e.status===0||e.status>=500)){
            setUncertain(true);setProgress('No sabemos si la dirección se guardó. Consulta tus direcciones y selecciona explícitamente la que usarás; no la enviaremos de nuevo.');
          }
          throw e;
        }
      }
      if(!address)throw new Error('Elige una dirección para continuar.');
      let savedCustomer=checkpoint.current.customer??customer;
      if(contactChanged&&!checkpoint.current.customer){
        const result=await api('/me',customerEnvelope,{method:customer.profile?'PATCH':'PUT',body:{full_name:name.trim(),phone:telephone}});
        savedCustomer=result.data;checkpoint.current.customer=savedCustomer;setHasCheckpoint(true);setContactSaved(true);setProgress('Tu contacto ya se guardó en tu perfil.');
      }
      if(currentSession().session?.user.id!==user)return;
      // Rehydrate inside the same lock used by checkout before replacing the draft.
        await useCartStore.persist.rehydrate();
        if(currentSession().session?.user.id!==user)return;
        if(cartFingerprint(useCartStore.getState().items)!==base)throw new Error('La bolsa cambió. Recarga la selección antes de guardar.');
        useCartStore.setState({items:validateDraftItems(items)});
        onSaved(address!,savedCustomer);
      });
    }catch(e){
      if(e instanceof ApiError&&e.fields)setErrors(Object.fromEntries(Object.keys(e.fields).map(key=>[key,'Revisa este dato para continuar.'])));
      fail((checkpoint.current.address?'La dirección se guardó. ':'')+(checkpoint.current.customer?'El contacto se guardó. ':'')+(e instanceof ApiError?(e.status===0||e.status>=500?'No pudimos confirmar el resto de los cambios. Tu borrador se conserva; puedes retomar el guardado.':readErrorMessage(e,'los datos de tu cuenta')):(e as Error).message));}
    finally{lock.current=false;setBusy(false);}
  }
  const requestClose=()=>{if(!busy)setStage('exit');};
  function changeVariant(index:number,id:string){
    try{
      setItems(validateDraftItems(items.map((item,n)=>n===index?{...item,variantId:id}:item)));
      setPendingColors(current=>{const next={...current};delete next[items[index].variantId];return next;});setError('');
    }catch(e){setError((e as Error).message);}
  }
  function chooseAddress(id:string){const address=list.find(a=>a.id===id);setAddressId(id);setDestination(address?addressBody(address):{...emptyAddress});setAddressMode('');setErrors({});}
  return <CheckoutDialog title={stage==='exit'?'¿Quieres salir de la edición?':stage==='save'?'¿Guardamos tus cambios?':'Edita tu pedido'} wide={stage==='edit'} onClose={stage==='edit'?requestClose:()=>{if(!busy)setStage('edit');}}>
    {stage!=='edit'?<><div className="checkout-dialog-body"><p>{stage==='save'?'Guardaremos tu selección y la dirección elegida. Si cambiaste nombre o teléfono, también actualizaremos tu perfil. Esto todavía no envía el pedido.':dirty?'Tu borrador sigue aquí. Puedes seguir editando, guardar o descartar los cambios que aún no se hayan guardado.':'Tu selección no ha cambiado. ¿Cerramos el editor?'}</p>{progress&&<p role="status">{progress}</p>}</div><footer className="checkout-dialog-actions"><button className="customer-button" disabled={busy} onClick={()=>setStage('edit')}>Seguir editando</button>{stage==='exit'&&<button className="customer-button" disabled={busy} onClick={()=>{const a=checkpoint.current.address??source;const c=checkpoint.current.customer;if(a&&(checkpoint.current.address||c))onSaved(a,c??customer,"Conservamos lo ya guardado en tu cuenta. Los cambios pendientes de la selección se descartaron.");else onClose();}}>{dirty?'Descartar cambios':'Salir del editor'}</button>}{(dirty||stage==='save')&&<button className="order-primary" disabled={busy||uncertain||conflict} onClick={()=>{if(stage==='exit'){if(validate())setStage('save');}else void save();}}>{busy?'Guardando…':stage==='save'?'Guardar y salir':'Guardar cambios'}</button>}</footer></>:
    <><div ref={editorRef} className="checkout-dialog-body">
      {error&&<p role="alert" className="customer-error">{error}</p>}{progress&&<p role="status">{progress}</p>}
      {conflict&&<button className="customer-button" onClick={async()=>{await useCartStore.persist.rehydrate();const current=useCartStore.getState().items;setBase(cartFingerprint(current));setItems(current.map(i=>({...i})));setPendingColors({});setConflict(false);setError('Selección actualizada. Revisa los artículos antes de guardar.');}}>Recargar selección</button>}
      {uncertain&&<section><h3>Elige la dirección guardada</h3><button className="customer-button" disabled={busy} onClick={async()=>{setBusy(true);try{const result=await api('/addresses',addressesEnvelope);setList(result.data);}catch(e){setError(readErrorMessage(e,'tus direcciones'));}finally{setBusy(false);}}}>Consultar direcciones guardadas</button>{list.map(a=><button className="checkout-recovery-address customer-button" key={a.id} onClick={()=>{checkpoint.current.address=a;setHasCheckpoint(true);setAddressId(a.id);setDestination(addressBody(a));setUncertain(false);setProgress('Dirección elegida. Puedes retomar el guardado; no crearemos otra.');}}>{a.label} · {a.address} · {a.municipality}</button>)}</section>}
      <fieldset disabled={frozen} className="editor-section"><legend>01 · Tu selección</legend>
      {items.map((item,index)=>{const resolved=resolveCartItem(item);if(!resolved)return null;const p=resolved.product;return <div className="editor-line" key={`${index}-${item.variantId}`}><Image src={(p.colors.find(c=>c.id===pendingColors[item.variantId])??resolved.color).photos[0].src} alt={p.name} width={65} height={85}/><div><h3>{p.name}</h3><label>Color<select value={pendingColors[item.variantId]??resolved.variant.colorId} onChange={e=>{const candidate=p.variants.find(v=>v.available&&v.colorId===e.target.value&&v.size===resolved.variant.size);if(candidate)changeVariant(index,candidate.id);else setPendingColors({...pendingColors,[item.variantId]:e.target.value});}}>{p.colors.filter(c=>p.variants.some(v=>v.colorId===c.id&&v.available)).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Talla<select value={pendingColors[item.variantId]?"":item.variantId} onChange={e=>{if(e.target.value)changeVariant(index,e.target.value);}}><option value="">Elige una talla</option>{p.variants.filter(v=>v.available&&v.colorId===(pendingColors[item.variantId]??resolved.variant.colorId)).map(v=><option key={v.id} value={v.id}>{v.size}</option>)}</select></label><label>Cantidad<input type="number" min={1} max={99} aria-invalid={!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>99} aria-describedby={`quantity-error-${index}`} value={item.quantity} onChange={e=>setItems(items.map((i,n)=>n===index?{...i,quantity:Number(e.target.value)}:i))}/><small id={`quantity-error-${index}`}>{(!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>99)&&"Elige entre 1 y 99 pares."}</small></label><button type="button" className="order-text-button" onClick={()=>{setItems(items.filter((_,n)=>n!==index));setPendingColors(current=>{const next={...current};delete next[item.variantId];return next;});}}>Quitar {p.name}</button></div></div>;})}
      {!items.length&&<p>Añade al menos un artículo para guardar tu selección.</p>}
      <div className="editor-add"><h3>Añadir un artículo</h3><label>Producto<select value={productId} onChange={e=>{setProductId(e.target.value);setColor('');setVariantId('');}}><option value="">Elige un producto</option>{products.filter(p=>p.variants.some(v=>v.available)).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      {product&&<><Image src={(product.colors.find(c=>c.id===color)??product.colors[0]).photos[0].src} alt={product.name} width={90} height={110}/><label>Color del artículo<select value={color} onChange={e=>{setColor(e.target.value);setVariantId('');}}><option value="">Elige un color</option>{product.colors.filter(c=>product.variants.some(v=>v.colorId===c.id&&v.available)).map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label><label>Talla del artículo<select value={variantId} disabled={!color} onChange={e=>setVariantId(e.target.value)}><option value="">Elige una talla</option>{product.variants.filter(v=>v.available&&v.colorId===color).map(v=><option value={v.id} key={v.id}>{v.size}</option>)}</select></label><label>Pares a añadir<input type="number" min={1} max={99} value={quantity} onChange={e=>setQuantity(Number(e.target.value))}/></label><button type="button" className="customer-button" disabled={!variantId} onClick={()=>{try{setItems(mergeDraftLine(items,{productId,variantId,quantity}));setError('');setVariantId('');setQuantity(1);}catch(e){setError((e as Error).message);}}}>Añadir a mi selección</button></>}
      </div></fieldset>
      <fieldset disabled={busy||contactSaved} className="editor-section"><legend>02 · Tus datos de contacto</legend><p>Al guardar, tu nombre y teléfono también se actualizarán en tu perfil.</p><label>Nombre completo<input name="full_name" value={name} maxLength={120} aria-invalid={!!errors.full_name} aria-describedby="editor-name-error" onChange={e=>setName(e.target.value)}/></label><small id="editor-name-error">{errors.full_name}</small><label>Teléfono de contacto<input name="phone" type="tel" value={telephone} maxLength={16} aria-invalid={!!errors.phone} aria-describedby="editor-phone-error" onChange={e=>setTelephone(e.target.value)}/></label><small id="editor-phone-error">{errors.phone}</small><p>Correo de tu cuenta: {customer.email}</p></fieldset>
      <section className="editor-section"><h3>03 · Tu dirección de entrega</h3><label>Dirección guardada<select disabled={frozen} value={addressId} onChange={e=>chooseAddress(e.target.value)}><option value="">Añadir una nueva dirección</option>{list.map(a=><option value={a.id} key={a.id}>{a.label} · {a.municipality}</option>)}</select></label><AddressFields value={destination} errors={errors} disabled={frozen} onChange={setDestination}/>
      {source&&addressChanged&&<fieldset disabled={frozen}><legend>¿Cómo guardamos esta dirección?</legend><label className="customer-checkbox"><input type="radio" name="address-mode" checked={addressMode==='update'} onChange={()=>setAddressMode('update')}/><span>Actualizar esta dirección · También cambia en Mi cuenta.</span></label><label className="customer-checkbox"><input type="radio" name="address-mode" checked={addressMode==='copy'} onChange={()=>{setAddressMode('copy');setDestination({...destination,is_default:false});}}/><span>Guardar como nueva dirección · Conservamos la anterior.</span></label></fieldset>}</section>
    </div><footer className="checkout-dialog-actions"><p><strong>{items.reduce((n,i)=>n+i.quantity,0)} pares · {formatMoney(cartSubtotal(items))}</strong><br/><small>Subtotal estimado · Costo de envío se confirma según municipio</small></p><button className="customer-button" disabled={busy} onClick={requestClose}>Cancelar</button><button className="order-primary" disabled={busy||uncertain||conflict} onClick={()=>{if(validate())setStage('save');}}>Guardar cambios</button></footer></>}
  </CheckoutDialog>;
}
