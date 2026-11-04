"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {z} from "zod";
import {signOut,useSession} from "@/lib/auth/session";
import {useCustomerApi,errorMessage,readErrorMessage} from "./api";
import {useCustomer} from "./customer-provider";
import {AccountNav,CustomerForm,CustomerFrame,type Field} from "./ui";
import { OrderHistory } from './order-history';
import {addressInput,addressEnvelope,addressesEnvelope,customerEnvelope,profileInput,orderEnvelope,statusLabels,paymentLabels,type Address,type CustomerOrder} from "./contracts";

export function CustomerGate({children,next="/cuenta/"}:{children:React.ReactNode;next?:string}){
  const auth=useSession();const customer=useCustomer();
  if(auth.status==="restoring")return <p role="status">Restaurando tu sesión…</p>;
  if(auth.status==="unconfigured"||auth.status==="unavailable")return <p role="alert">El acceso no está disponible. Revisa la configuración pública y tu conexión.</p>;
  if(!auth.session)return <section><h2>Tu selección te espera.</h2><p>Ingresa o crea tu cuenta para continuar. Conservamos tu bolsa.</p><div className="customer-actions"><Link href={`/cuenta/ingresar/?next=${encodeURIComponent(next)}`}>Ingresar a mi cuenta</Link><Link href={`/cuenta/registro/?next=${encodeURIComponent(next)}`}>Crear mi cuenta</Link></div></section>;
  if(customer.loading)return <p role="status">Preparando tu espacio…</p>;
  if(customer.error)return <section><p role="alert">{customer.error}</p><button className="customer-button" onClick={customer.reload}>Volver a consultar</button><div className="customer-actions"><Link href={`/cuenta/ingresar/?next=${encodeURIComponent(next)}`}>Volver a ingresar</Link><Link href="/cuenta/verificar-correo/">Confirmar mi correo</Link><button onClick={()=>void signOut()}>Cerrar sesión</button></div></section>;
  return children;
}
const profileFields:Field[]=[{name:"full_name",label:"Nombre completo",maxLength:120,autoComplete:"name"},{name:"phone",label:"Teléfono de contacto (opcional en el perfil)",type:"tel",maxLength:16,autoComplete:"tel"}];
export function ProfileForm(){
  const {customer,reload}=useCustomer();const api=useCustomerApi();const session=useSession();
  return <><p>Correo verificado: {customer?.email}</p><p>Para confirmar una solicitud necesitamos tu nombre y un teléfono con código de país. Ejemplo: +50370000000.</p><CustomerForm key={customer?.profile?.updated_at??"new"} schema={profileInput} fields={profileFields} values={{full_name:customer?.profile?.full_name??String(session.session?.user.user_metadata?.full_name??""),phone:customer?.profile?.phone??""}} submit="Guardar mi perfil" onSave={async data=>{await api("/me",customerEnvelope,{method:customer?.profile?"PATCH":"PUT",body:data});reload();}}/></>;
}
export function AccountPage(){return <CustomerFrame title="Un espacio muy tuyo." intro="Los detalles que te acompañan, en un solo lugar."><CustomerGate><AccountNav/><div className="customer-composition"><section><h2>Mi perfil</h2><ProfileForm/></section><aside className="customer-note"><h2>Tu cuenta, con cuidado.</h2><p>El correo y la contraseña se gestionan mediante el servicio de autenticación. Tu perfil comercial no cambia los permisos administrativos.</p><button className="customer-button" onClick={()=>void signOut()}>Cerrar sesión</button></aside></div></CustomerGate></CustomerFrame>;}
export const addressFields:Field[]=[{name:"label",label:"Nombre de la dirección",maxLength:60},{name:"department",label:"Departamento",maxLength:100,autoComplete:"address-level1"},{name:"municipality",label:"Municipio",maxLength:100,autoComplete:"address-level2"},{name:"address",label:"Dirección detallada",maxLength:500,autoComplete:"street-address"},{name:"notes",label:"Indicaciones adicionales (opcional)",maxLength:500},{name:"is_default",label:"Usar como dirección predeterminada",type:"checkbox"}];
export function useAddresses(){
  const generation=useRef(0);
  const api=useCustomerApi();const [addresses,setAddresses]=useState<Address[]|null>(null);const [error,setError]=useState("");const [version,setVersion]=useState(0);const [loadedVersion,setLoadedVersion]=useState(-1);const [message,setMessage]=useState("");
  useEffect(()=>{const ticket=++generation.current;const controller=new AbortController();api("/addresses",addressesEnvelope,{signal:controller.signal}).then(r=>{if(ticket!==generation.current)return;setAddresses(r.data);setMessage(version>0?(r.data.length?"Direcciones actualizadas.":"Aún no hay direcciones guardadas."):"");}).catch(e=>{if(!controller.signal.aborted&&ticket===generation.current)setError(readErrorMessage(e,"tus direcciones"));}).finally(()=>{if(!controller.signal.aborted&&ticket===generation.current)setLoadedVersion(version);});return()=>controller.abort();},[api,version]);
  return {addresses,error,loading:version!==loadedVersion,message,add:(value:Address)=>{generation.current++;setError("");setMessage("");setLoadedVersion(version);setAddresses(current=>[...(current??[]).filter(a=>a.id!==value.id).map(a=>value.is_default?{...a,is_default:false}:a),value]);},reload:()=>{setError("");setMessage("");setVersion(v=>v+1);}};
}
export function AddressesContent(){
  const {addresses,error,reload}=useAddresses();const api=useCustomerApi();const [editing,setEditing]=useState<Address|"new"|null>(null);const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);
  const selected=editing&&editing!=="new"?editing:null;
  async function remove(item:Address){if(busy||!window.confirm(`¿Eliminar la dirección «${item.label}»? Los pedidos anteriores conservan su entrega.`))return;setBusy(true);try{await api(`/addresses/${item.id}`,z.undefined(),{method:"DELETE"});reload();setMessage("Dirección eliminada.");}catch(e){setMessage(errorMessage(e));}finally{setBusy(false);}}
  return <><p>Puedes guardar hasta 20 direcciones. Seleccionar una predeterminada no confirma una entrega ni cambia pedidos anteriores.</p>{error&&<p role="alert">{error}<button className="customer-button" onClick={reload}>Reintentar</button></p>}{!addresses&&!error&&<p role="status">Consultando tus direcciones…</p>}
    <ul className="customer-list">{addresses?.map(item=><li className="customer-card" key={item.id}><h2>{item.label}</h2>{item.is_default&&<p>Dirección predeterminada</p>}<p>{item.address}<br/>{item.municipality}, {item.department}</p>{item.notes&&<p>{item.notes}</p>}<div className="customer-actions"><button disabled={busy} onClick={()=>setEditing(item)}>Editar {item.label}</button><button disabled={busy} onClick={()=>void remove(item)}>Eliminar {item.label}</button>{!item.is_default&&<button disabled={busy} onClick={async()=>{setBusy(true);try{await api(`/addresses/${item.id}`,addressEnvelope,{method:"PATCH",body:{is_default:true}});reload();}catch(e){setMessage(errorMessage(e));}finally{setBusy(false);}}}>Elegir predeterminada</button>}</div></li>)}</ul>
    {addresses?.length===0&&<p>Aún no tienes direcciones guardadas. Añade la primera para preparar tu solicitud.</p>}
    {!editing?<button className="customer-button" onClick={()=>setEditing("new")}>Añadir dirección</button>:<section><h2>{selected?"Editar dirección":"Una nueva dirección"}</h2><CustomerForm key={selected?.id??"new"} addressChoice={!!selected} schema={addressInput} fields={addressFields} values={selected?{label:selected.label,department:selected.department,municipality:selected.municipality,address:selected.address,notes:selected.notes,is_default:selected.is_default}:{is_default:false}} submit="Guardar dirección" onSave={async (data,copy)=>{await api(selected&&!copy?`/addresses/${selected.id}`:"/addresses",addressEnvelope,{method:selected&&!copy?"PATCH":"POST",body:data});setEditing(null);reload();setMessage("Dirección guardada.");}}/><button className="customer-button" onClick={()=>setEditing(null)}>Cancelar edición</button></section>}
    <p role="status">{message}</p></>;
}
export function AddressesPage(){const {customer}=useCustomer();return <CustomerFrame title="Tus lugares favoritos."><CustomerGate next="/cuenta/direcciones/"><AccountNav/>{customer?.profile?<AddressesContent/>:<><p>Primero guarda tu perfil para añadir direcciones.</p><ProfileForm/></>}</CustomerGate></CustomerFrame>;}
export function OrderDetail({value}:{value:CustomerOrder}){
  return <section className="customer-order"><h2>Solicitud recibida</h2><p>{value.reference}</p><p>Pedido oficial FORCÉ · En preparación artesanal.</p><dl><div><dt>Fecha</dt><dd>{value.created_at?new Intl.DateTimeFormat("es-SV",{dateStyle:"long"}).format(new Date(value.created_at)):"No disponible"}</dd></div><div><dt>Estado comercial</dt><dd>{statusLabels[value.status]}</dd></div><div><dt>Verificación de pago</dt><dd>{paymentLabels[value.payment_status]} · Coordinado por transferencia o efectivo.</dd></div><div><dt>Contacto registrado</dt><dd>{value.contact.name}<br/>{value.contact.email}<br/>{value.contact.phone}</dd></div><div><dt>Entrega registrada</dt><dd>{value.delivery.address}<br/>{value.delivery.municipality}, {value.delivery.department}<br/>{value.delivery.notes}</dd></div></dl><ul className="customer-order-items">{value.items?.map(item=><li key={item.id}>{item.product_name} · {item.color} · Talla {item.shoe_size} · {item.quantity} × ${item.unit_price} = ${item.line_total} USD</li>)}</ul><p>Subtotal: ${value.subtotal} USD.</p><p>Envío y entrega en proceso de coordinación directa.</p></section>;
}
export function OrdersContent(){
  const id=useSearchParams().get('id');const api=useCustomerApi();
  const [result,setResult]=useState<{id:string;detail?:CustomerOrder;error?:string}|null>(null);const [version,setVersion]=useState(0);
  useEffect(()=>{const controller=new AbortController();if(!id||!z.uuid().safeParse(id).success)return;api(`/orders/${id}`,orderEnvelope,{signal:controller.signal}).then(r=>{if(!controller.signal.aborted)setResult({id,detail:r.data});}).catch(e=>{if(!controller.signal.aborted)setResult({id,error:readErrorMessage(e,"tus solicitudes")});});return()=>controller.abort();},[api,id,version]);
  if(!id||!z.uuid().safeParse(id).success)return <p>No hay una solicitud válida para mostrar. <Link href="/cuenta/pedidos/">Consultar mis pedidos</Link></p>;
  const visible=result?.id===id?result:null;
  if(!visible)return <p role="status">Consultando tus solicitudes…</p>;
  if(visible.error)return <><p role="alert">{visible.error}</p><button className="customer-button" onClick={()=>setVersion(v=>v+1)}>Volver a consultar</button></>;
  return visible.detail?<><OrderDetail value={visible.detail}/><div className="customer-actions"><Link href="/cuenta/pedidos/">Mis pedidos</Link><Link href="/catalogo/">Volver a la boutique</Link></div></>:null;
}
export function OrdersPage({confirmation=false}:{confirmation?:boolean}){return <CustomerFrame title={confirmation?"Un deseo, recibido.":"Tus solicitudes"} intro={confirmation?undefined:'Consulta tus artículos, acompaña el estado de tu solicitud y encuentra sus detalles en un solo lugar.'}><CustomerGate next="/cuenta/pedidos/"><AccountNav/>{confirmation?<OrdersContent/>:<OrderHistory/>}</CustomerGate></CustomerFrame>;}
