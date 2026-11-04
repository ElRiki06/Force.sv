"use client";
import { useEffect, useId, useRef } from 'react';

export function CheckoutDialog({title,onClose,children,wide=false,closeDisabled=false,returnFocus}:{title:string;onClose:()=>void;children:React.ReactNode;wide?:boolean;closeDisabled?:boolean;returnFocus?:()=>HTMLElement|null}){
  const ref=useRef<HTMLDialogElement>(null);const titleId=useId();const close=useRef(onClose);const fallbackFocus=useRef(returnFocus);
  useEffect(()=>{close.current=onClose;},[onClose]);
  useEffect(()=>{
    const dialog=ref.current;if(!dialog)return;const invoker=document.activeElement as HTMLElement|null;const restoreFallback=fallbackFocus.current;
    const cancel=(event:Event)=>{event.preventDefault();close.current();};
    dialog.addEventListener('cancel',cancel);if(!dialog.open)dialog.showModal();
    return()=>{dialog.removeEventListener('cancel',cancel);dialog.close();if(invoker?.isConnected&&invoker!==document.body&&!dialog.contains(invoker)){invoker.focus({preventScroll:true});if(document.activeElement===invoker)return;}restoreFallback?.()?.focus({preventScroll:true});};
  },[]);
  useEffect(()=>{ref.current?.querySelector<HTMLElement>('h2')?.focus();},[title]);
  return <dialog ref={ref} aria-labelledby={titleId} className={`checkout-dialog${wide?' checkout-dialog-wide':''}`}><header><div><p className="order-eyebrow">FORCÉ / A tu manera</p><h2 id={titleId} tabIndex={-1} autoFocus>{title}</h2></div><button type="button" className="checkout-close" disabled={closeDisabled} onClick={onClose} aria-label="Cerrar">×</button></header>{children}</dialog>;
}
