"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { z } from "zod";
import { motion, useReducedMotion } from "motion/react";
import { ApiError } from "@/lib/http";
import { errorMessage } from "./api";
import "./customer.css";
import { AddressFields, addressDraftErrors, emptyAddress } from "./address-fields";
import { CheckoutDialog } from '@/features/order/checkout-dialog';
import '@/features/order/editor.css';

export function CustomerFrame({title,intro,children}:{title:string;intro?:string;children:React.ReactNode}){
  const reduced=useReducedMotion();
  return <main id="contenido" className="customer-page"><motion.header initial={{opacity:reduced?1:0}} animate={{opacity:1}}><p className="customer-signature">Tu espacio en FORCÉ</p><h1>{title}</h1>{intro&&<p className="customer-intro">{intro}</p>}</motion.header>{children}</main>;
}
export function AccountNav(){return <nav className="customer-nav" aria-label="Mi cuenta"><Link href="/cuenta/">Mi perfil</Link><Link href="/cuenta/direcciones/">Mis direcciones</Link><Link href="/cuenta/pedidos/">Mis pedidos</Link><Link href="/cuenta/recuperar/">Seguridad</Link></nav>;}
export function PasswordField({name,label,describedBy,invalid,autoComplete="current-password"}:{name:string;label:string;describedBy:string;invalid:boolean;autoComplete?:string}){
  const [visible,setVisible]=useState(false);
  return <><label htmlFor={`customer-${name}`}>{label}</label><div className="customer-password"><input id={`customer-${name}`} name={name} type={visible?"text":"password"} autoComplete={autoComplete} aria-invalid={invalid} aria-describedby={describedBy}/><button type="button" aria-label={`${visible?"Ocultar":"Mostrar"} ${label.toLowerCase()}`} aria-pressed={visible} onClick={()=>setVisible(v=>!v)}>{visible?"Ocultar":"Mostrar"}</button></div></>;
}
export type Field={name:string;label:string;type?:"text"|"email"|"password"|"tel"|"checkbox";maxLength?:number;autoComplete?:string};
export function CustomerForm<T>({schema,fields,values={},submit,onSave,addressChoice=false}:{schema:z.ZodType<T>;fields:Field[];values?:Record<string,string|boolean|null>;submit:string;onSave:(data:T,saveAsNew?:boolean)=>Promise<void>;addressChoice?:boolean}){
  const [errors,setErrors]=useState<Record<string,string>>({});const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);
  const isAddress=fields.some(field=>field.name==="municipality");
  const [destination,setDestination]=useState(()=>({...emptyAddress,...Object.fromEntries(Object.entries(values).filter(([key])=>key in emptyAddress))}));
  const lock=useRef(false);
  const [choosing,setChoosing]=useState(false);const resolveChoice=useRef<((value:boolean|null)=>void)|null>(null);
  const [copyDefault,setCopyDefault]=useState(false);const copyDefaultRef=useRef(false);
  const choose=(value:boolean|null)=>{setChoosing(false);resolveChoice.current?.(value);resolveChoice.current=null;};
  return <>{choosing&&<CheckoutDialog title="¿Cómo guardamos esta dirección?" onClose={()=>choose(null)}><div className="checkout-dialog-body"><p>Puedes actualizarla también en tu cuenta o conservar la anterior y guardar una nueva.</p><label className="customer-checkbox"><input type="checkbox" checked={copyDefault} onChange={e=>{setCopyDefault(e.target.checked);copyDefaultRef.current=e.target.checked;}}/><span>Si guardo una nueva dirección, hacerla predeterminada.</span></label></div><footer className="checkout-dialog-actions"><button className="customer-button" onClick={()=>choose(null)}>Seguir editando</button><button className="customer-button" onClick={()=>choose(false)}>Actualizar esta dirección</button><button className="order-primary" onClick={()=>choose(true)}>Guardar como nueva dirección</button></footer></CheckoutDialog>}<form className="customer-form" noValidate onSubmit={async event=>{
    event.preventDefault();if(lock.current)return;
    const form=event.currentTarget;const raw=new FormData(form);const data:Record<string,unknown>={};
    fields.forEach(field=>{const value=raw.get(field.name);data[field.name]=field.type==="checkbox"?value==="on":field.name==="phone"||field.name==="notes"?(value||null):value;});
    if(isAddress)Object.assign(data,destination);
    if(isAddress){const next=addressDraftErrors(destination);if(destination.department===values.department&&destination.municipality===values.municipality){delete next.department;delete next.municipality;}if(Object.keys(next).length){setErrors(next);setMessage("Revisa los campos señalados.");form.querySelector<HTMLElement>('[name="'+Object.keys(next)[0]+'"]')?.focus();return;}}
    const parsed=schema.safeParse(data);
    if(!parsed.success){const next:Record<string,string>={};parsed.error.issues.forEach(i=>{next[String(i.path[0])]??=i.message;});setErrors(next);setMessage("Revisa los campos señalados.");form.querySelector<HTMLInputElement>(`[name="${Object.keys(next)[0]}"]`)?.focus();return;}
    setErrors({});setMessage("");setBusy(true);lock.current=true;
    try{let copy=false;if(addressChoice){setCopyDefault(false);copyDefaultRef.current=false;const choice=await new Promise<boolean|null>(resolve=>{resolveChoice.current=resolve;setChoosing(true);});if(choice===null)return;copy=choice;}const output=copy&&isAddress?schema.parse({...data,is_default:copyDefaultRef.current}):parsed.data;await onSave(output,copy);setMessage("Información guardada.");}catch(error){setMessage(errorMessage(error));if(error instanceof ApiError&&error.fields){const next=Object.fromEntries(Object.keys(error.fields).map(k=>[k,'Revisa este dato para continuar.']));setErrors(next);form.querySelector<HTMLInputElement>(`[name="${Object.keys(next)[0]}"]`)?.focus();}}finally{setBusy(false);lock.current=false;}
  }}>
    {isAddress?<AddressFields value={destination} onChange={setDestination} errors={errors} disabled={busy}/>:fields.map(field=><div className="customer-field" key={field.name}>{field.type==="password"?<PasswordField name={field.name} label={field.label} invalid={!!errors[field.name]} describedBy={`customer-error-${field.name}`} autoComplete={field.autoComplete}/>:field.type==="checkbox"?<label className="customer-checkbox"><input type="checkbox" name={field.name} defaultChecked={values[field.name]===true}/>{field.label}</label>:<><label htmlFor={`customer-${field.name}`}>{field.label}</label><input id={`customer-${field.name}`} name={field.name} type={field.type??"text"} defaultValue={String(values[field.name]??"")} maxLength={field.maxLength} autoComplete={field.autoComplete} aria-invalid={!!errors[field.name]} aria-describedby={`customer-error-${field.name}`}/></>}<small id={`customer-error-${field.name}`}>{errors[field.name]??""}</small></div>)}
    <button className="order-primary" disabled={busy} aria-busy={busy}>{busy?"Un momento…":submit}</button><p role="status" aria-live="polite">{message}</p>
  </form></>;
}
