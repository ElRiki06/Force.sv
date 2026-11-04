"use client";
import { useEffect, useSyncExternalStore } from "react";
import type { Session } from "@supabase/supabase-js";
import { AUTH_STORAGE_KEY, authClient } from "./client";

type Snapshot = { status:"restoring"|"ready"|"unavailable"|"unconfigured"; session:Session|null; recovery:boolean; revision:number };
const initial:Snapshot={status:"restoring",session:null,recovery:false,revision:0};
let snapshot=initial;
const listeners=new Set<()=>void>();
const requests=new Set<AbortController>();
let started=false;
function publish(next:Snapshot){if(next.session?.user.id!==snapshot.session?.user.id){requests.forEach(c=>c.abort());requests.clear();}snapshot=next;listeners.forEach(fn=>fn());}
export function trackRequest(controller:AbortController){requests.add(controller);return()=>requests.delete(controller);}
function subscribe(fn:()=>void){listeners.add(fn);return()=>{listeners.delete(fn);};}
function recoveryFor(user:string|undefined) {
  try {const mark=JSON.parse(sessionStorage.getItem("force-recovery")??"null");return !!user&&mark?.user===user&&mark.until>Date.now();}catch{return false;}
}
export function finishRecovery(){try{sessionStorage.removeItem("force-recovery");}catch{} publish({...snapshot,recovery:false});}
export function startSession(){
  if(started)return;
  started=true;
  const client=authClient();
  if(!client){publish({...initial,status:"unconfigured"});return;}
  let reconciliation=0;
  // BroadcastChannel and the browser's storage notification can arrive in
  // different tasks. Reconcile through the SDK once storage is observable;
  // never derive identity by parsing an event's raw stored credentials.
  window.addEventListener("storage",event=>{
    if(event.storageArea!==window.localStorage||(event.key!==AUTH_STORAGE_KEY&&event.key!==null))return;
    const ticket=++reconciliation;
    void client.auth.getSession().then(({data,error})=>{
      if(ticket!==reconciliation)return;
      publish({status:error?"unavailable":"ready",session:error?null:data.session,recovery:error?false:recoveryFor(data.session?.user.id),revision:snapshot.revision+1});
    }).catch(()=>{if(ticket===reconciliation)publish({...snapshot,status:"unavailable",session:null,recovery:false,revision:snapshot.revision+1});});
  });
  client.auth.onAuthStateChange((event,session)=>{
    reconciliation++;
    if(event==="PASSWORD_RECOVERY"&&session){try{sessionStorage.setItem("force-recovery",JSON.stringify({user:session.user.id,until:Date.now()+600000}));}catch{}}
    if(event==="SIGNED_OUT"){try{sessionStorage.removeItem("force-recovery");}catch{}}
    const recovery=event==="PASSWORD_RECOVERY"||recoveryFor(session?.user.id);
    publish({status:"ready",session,recovery,revision:snapshot.revision+1});
  });
  void client.auth.getSession().then(({error})=>{if(error)publish({...snapshot,status:"unavailable",session:null,recovery:false});}).catch(()=>publish({...snapshot,status:"unavailable",session:null,recovery:false}));
}
export function useSession(){return useSyncExternalStore(subscribe,()=>snapshot,()=>initial);}
export function SessionProvider({children}:{children:React.ReactNode}){useEffect(()=>{startSession();},[]);return children;}
export function currentSession(){return snapshot;}
export async function signOut(){
  publish({status:"ready",session:null,recovery:false,revision:snapshot.revision+1});
  try{const result=await authClient()?.auth.signOut();if(result?.error)await authClient()?.auth.signOut({scope:"local"});}catch{await authClient()?.auth.signOut({scope:"local"}).catch(()=>undefined);}
  finishRecovery();
}
