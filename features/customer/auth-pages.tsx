"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {useRouter,useSearchParams} from "next/navigation";
import {z} from "zod";
import {authClient} from "@/lib/auth/client";
import {finishRecovery,useSession} from "@/lib/auth/session";
import {CustomerForm,CustomerFrame,type Field} from "./ui";
import {safeReturn} from "./contracts";

const email=z.email("Escribe un correo válido.");
const password=z.string().min(8,"Utiliza al menos 8 caracteres.").max(128);
const login=z.object({email,password:z.string().min(1,"Escribe tu contraseña.")});
const signup=z.object({full_name:z.string().trim().min(2).max(120),email,password,confirmation:z.string()}).refine(v=>v.password===v.confirmation,{path:["confirmation"],message:"Las contraseñas no coinciden."});
const reset=z.object({password,confirmation:z.string()}).refine(v=>v.password===v.confirmation,{path:["confirmation"],message:"Las contraseñas no coinciden."});
const emailFields:Field[]=[{name:"email",label:"Correo electrónico",type:"email",autoComplete:"email"}];
const passwordFields:Field[]=[{name:"password",label:"Contraseña",type:"password",autoComplete:"new-password"},{name:"confirmation",label:"Confirmar contraseña",type:"password",autoComplete:"new-password"}];
export type AuthMode="ingresar"|"registro"|"verificar-correo"|"callback"|"recuperar"|"restablecer-contrasena";
function authFailure(status?:number){return new Error(status===429?"rate_limit":"auth_failed");}
function rememberReturn(path:string){try{sessionStorage.setItem("force-auth-return",path);}catch{}}
function clearReturn(){try{sessionStorage.removeItem("force-auth-return");}catch{}}
function callbackDestination(){try{return safeReturn(sessionStorage.getItem("force-auth-return"));}catch{return "/cuenta/";}}
const callbacks=new Map<string,Promise<boolean>>();
async function processCallback(){
  const url=new URL(window.location.href);const key=url.href;
  const existing=callbacks.get(key);if(existing)return existing;
  const task=(async()=>{
    const client=authClient();if(!client){window.history.replaceState(null,"",url.pathname);return false;}
    try{
      const fragment=new URLSearchParams(url.hash.slice(1));
      if(url.searchParams.has("error")||fragment.has("error"))return false;
      const initialized=await client.auth.initialize();
      if(initialized.error)return false;
      const hash=url.searchParams.get("token_hash");const type=url.searchParams.get("type");
      if(hash){if(type!=="signup"&&type!=="recovery")return false;const {error}=await client.auth.verifyOtp({token_hash:hash,type});if(error)return false;}
      const {data,error}=await client.auth.getUser();
      return !error&&!!data.user&&!!data.user.email_confirmed_at;
    }finally{window.history.replaceState(null,"",url.pathname);callbacks.delete(key);}
  })();callbacks.set(key,task);return task;
}
export function AuthPage({mode}:{mode:AuthMode}){
  const router=useRouter();const params=useSearchParams();const auth=useSession();
  const destination=safeReturn(params.get("next"));
  const [callbackReturn,setCallbackReturn]=useState("/cuenta/");
  const [notice,setNotice]=useState("");const [callback,setCallback]=useState<"loading"|"valid"|"invalid">("loading");const [sent,setSent]=useState(false);
  const once=useRef(false);
  useEffect(()=>{
    if(mode!=="callback"&&mode!=="restablecer-contrasena")return;
    if(once.current)return;once.current=true;
    const savedReturn=mode==="callback"?callbackDestination():"/cuenta/";
    void processCallback().then(ok=>{if(ok&&mode==="callback"){setCallbackReturn(savedReturn);clearReturn();}setCallback(ok?"valid":"invalid");}).catch(()=>setCallback("invalid"));
  },[mode]);
  const titles:Record<AuthMode,string>={ingresar:"Qué gusto verte de nuevo.",registro:"Un espacio muy tuyo.","verificar-correo":"Un paso en tu correo.",callback:"Tu próximo paso.",recuperar:"Volvamos a encontrarnos.","restablecer-contrasena":"Una nueva contraseña."};
  const intro=destination==="/pedido/"?"Tu selección te espera. Ingresa a tu cuenta para formalizar tu solicitud de compra.":"Tu perfil, tus direcciones y cada selección, en un mismo lugar.";
  const run=async(work:()=>Promise<void>)=>{setNotice("");try{await work();}catch(error){setNotice(error instanceof Error&&error.message==="rate_limit"?"Demasiados intentos. Espera antes de volver a intentar.":"No pudimos completar el acceso. Revisa los datos, el enlace y tu conexión.");throw error;}};
  const cooldown=(kind:string)=>{const name=`force-auth-cooldown:${kind}`;try{const until=Number(sessionStorage.getItem(name)??0);if(until>Date.now())throw authFailure(429);sessionStorage.setItem(name,String(Date.now()+60000));}catch(error){if(error instanceof Error&&error.message==="rate_limit")throw error;}};
  const client=()=>{const c=authClient();if(!c)throw new Error("configuration");return c;};
  const authLinks=<div className="customer-actions"><Link href={`/cuenta/ingresar/?next=${encodeURIComponent(destination)}`}>Ingresar</Link><Link href={`/cuenta/registro/?next=${encodeURIComponent(destination)}`}>Crear mi cuenta</Link><Link href="/cuenta/recuperar/">Recuperar contraseña</Link></div>;
  return <CustomerFrame title={titles[mode]} intro={intro}><div className="customer-composition"><section>
    {mode==="ingresar"&&<CustomerForm schema={login} fields={[...emailFields,{name:"password",label:"Contraseña",type:"password",autoComplete:"current-password"}]} submit="Ingresar a mi cuenta" onSave={data=>run(async()=>{rememberReturn(destination);const {error}=await client().auth.signInWithPassword(data);if(error)throw authFailure(error.status);clearReturn();router.replace(destination);})}/>}
    {mode==="registro"&&<CustomerForm schema={signup} fields={[{name:"full_name",label:"Nombre completo",autoComplete:"name",maxLength:120},...emailFields,...passwordFields]} submit="Crear mi cuenta" onSave={data=>run(async()=>{rememberReturn(destination);const {data:result,error}=await client().auth.signUp({email:data.email,password:data.password,options:{data:{full_name:data.full_name},emailRedirectTo:`${window.location.origin}/cuenta/callback/`}});if(error)throw authFailure(error.status);if(result.session)clearReturn();router.replace(result.session?destination:`/cuenta/verificar-correo/?next=${encodeURIComponent(destination)}`);})}/>}
    {(mode==="recuperar"||mode==="verificar-correo")&&<><p>{mode==="verificar-correo"?"Revisa tu bandeja de entrada y el correo no deseado. Abre el enlace para confirmar tu cuenta. Si venció, puedes solicitar otro.":"Te enviaremos un enlace para elegir una nueva contraseña."}</p><CustomerForm schema={z.object({email})} fields={emailFields} submit={mode==="recuperar"?"Enviar enlace de recuperación":"Solicitar otro correo"} onSave={data=>run(async()=>{cooldown(mode);if(mode==="recuperar"){const {error}=await client().auth.resetPasswordForEmail(data.email,{redirectTo:`${window.location.origin}/cuenta/restablecer-contrasena/`});if(error)throw authFailure(error.status);}else{const {error}=await client().auth.resend({type:"signup",email:data.email,options:{emailRedirectTo:`${window.location.origin}/cuenta/callback/`}});if(error)throw authFailure(error.status);}setSent(true);})}/>{sent&&<p role="status">Si la cuenta puede recibir este mensaje, encontrarás las instrucciones en tu correo. Espera al menos un minuto antes de solicitar otro.</p>}</>}
    {mode==="callback"&&(callback==="loading"?<p role="status">Verificando tu enlace…</p>:callback==="valid"?<><p>Tu identidad se verificó. Ya puedes continuar.</p><Link className="order-primary" href={callbackReturn}>Continuar</Link></>:<><p role="alert">El enlace no es válido o ya venció. Solicita otro o inicia sesión si ya confirmaste tu correo.</p><Link href="/cuenta/verificar-correo/">Solicitar otro enlace</Link></>)}
    {mode==="restablecer-contrasena"&&(callback==="loading"||auth.status==="restoring"?<p role="status">Verificando recuperación…</p>:callback==="valid"&&auth.recovery&&auth.session?<CustomerForm schema={reset} fields={passwordFields} submit="Guardar nueva contraseña" onSave={data=>run(async()=>{const {error}=await client().auth.updateUser({password:data.password});if(error)throw authFailure(error.status);finishRecovery();setSent(true);})}/>:sent?<p role="status">Contraseña actualizada. <Link href="/cuenta/">Ir a mi cuenta</Link></p>:<p role="alert">Necesitas un enlace de recuperación válido. <Link href="/cuenta/recuperar/">Solicitar otro enlace</Link></p>)}
    {notice&&<p className="customer-error" role="alert">{notice}</p>}{authLinks}
  </section><aside className="customer-note"><h2>A tu ritmo. A tu manera.</h2><p>Tu bolsa conserva los pares que elegiste mientras vuelves a tu cuenta.</p><p>Conservamos los artículos en tu bolsa. La confirmación del pago se coordina personalmente tras registrar la orden.</p><Link href="/catalogo/">Volver a la colección</Link></aside></div></CustomerFrame>;
}
