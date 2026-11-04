"use client";
import {createContext,use,useCallback,useEffect,useRef,useState} from "react";
import {useSession} from "@/lib/auth/session";
import {useCustomerApi,errorMessage} from "./api";
import {customerEnvelope,type Customer} from "./contracts";
import {useRouter} from "next/navigation";

const Context=createContext<{customer:Customer|null;loading:boolean;error:string;reload:()=>void;accept:(customer:Customer)=>void}|null>(null);
export function CustomerProvider({children}:{children:React.ReactNode}){
  const auth=useSession();const owner=auth.session?.user.id;const router=useRouter();
  const previousOwner=useRef<string|undefined>(undefined);
  useEffect(()=>{
    const previous=previousOwner.current;previousOwner.current=owner;
    if(!previous||previous===owner)return;
    // Keep this above the keyed CustomerData subtree: that subtree is
    // deliberately destroyed on account changes, but its old URL survives.
    const url=new URL(window.location.href);
    if(['/cuenta/pedidos/','/pedido/confirmacion/'].includes(url.pathname)&&url.searchParams.has('id')){
      url.searchParams.delete('id');
      router.replace(`${url.pathname}${url.search}${url.hash}`,{scroll:false});
    }
  },[owner,router]);
  return <CustomerData key={auth.session?.user.id??"guest"}>{children}</CustomerData>;
}
function CustomerData({children}:{children:React.ReactNode}){
  const auth=useSession();const user=auth.session?.user.id;const api=useCustomerApi();
  const [result,setResult]=useState<{user:string;customer:Customer|null;error:string}|null>(null);
  const [version,setVersion]=useState(0);const [busy,setBusy]=useState(false);
  const generation=useRef(0);
  const reload=useCallback(()=>setVersion(v=>v+1),[]);
  useEffect(()=>{
    if(!user)return;
    const controller=new AbortController();let active=true;const ticket=++generation.current;
    api("/me",customerEnvelope,{signal:controller.signal}).then(r=>{if(active&&ticket===generation.current)setResult({user,customer:r.data,error:""});}).catch(e=>{if(active&&ticket===generation.current&&!controller.signal.aborted)setResult({user,customer:null,error:errorMessage(e)});}).finally(()=>{if(active&&ticket===generation.current)setBusy(false);});
    return()=>{active=false;controller.abort();};
  },[api,user,version,auth.session?.access_token,auth.revision]);
  const refresh=useCallback(()=>{setBusy(true);reload();},[reload]);
  const visible=result?.user===user?result:null;
  return <Context value={{customer:visible?.customer??null,loading:!!user&&(!visible||busy),error:visible?.error??"",reload:refresh,accept:(customer)=>{generation.current++;setBusy(false);if(user)setResult({user,customer,error:""});}}}>{children}</Context>;
}
export function useCustomer(){const value=use(Context);if(!value)throw new Error("CustomerProvider required");return value;}
