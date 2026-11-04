"use client";
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCustomerApi, readErrorMessage } from './api';
import { ordersEnvelope, statusLabels, type CustomerOrder } from './contracts';
import { statusGuidance, orderDate, orderMoney } from './history-domain';
import { CustomerOrderSheet } from './order-sheet';
import { useSession } from '@/lib/auth/session';
import './history.css';

function HistoryCard({order,recent,page,onOpen}:{order:CustomerOrder;recent:boolean;page:number;onOpen:(id:string)=>void}){
  const query=new URLSearchParams();if(page>1)query.set('page',String(page));query.set('id',order.id);
  return <article className={`history-card${recent?' history-recent':''}`}>
    <div className="history-card-heading"><div>{recent&&<p className="history-caption">Tu solicitud más reciente</p>}<h2>{statusLabels[order.status]}</h2><p className="history-guidance">{statusGuidance[order.status]}</p></div><time dateTime={order.created_at??undefined}>{orderDate(order.created_at)}</time></div>
    <div className="history-card-footer"><div><p className="history-reference" translate="no">{order.reference}</p><p>Subtotal <strong>{orderMoney(order.subtotal)}</strong></p></div><Link className="customer-button" href={`/cuenta/pedidos/?${query}`} scroll={false} onNavigate={()=>onOpen(order.id)}>Ver solicitud</Link></div>
  </article>;
}
export function OrderHistory(){
  const owner=useSession().session?.user.id;
  const params=useSearchParams();const router=useRouter();const rawPage=Number(params.get('page')??1);const page=Number.isSafeInteger(rawPage)&&rawPage>0?rawPage:1;const id=params.get('id');
  const historyRef=useRef<HTMLElement>(null);const openedHere=useRef<string|null>(null);
  const api=useCustomerApi();const [version,setVersion]=useState(0);const generation=useRef(0);
  const [result,setResult]=useState<{owner:string|undefined;page:number;data?:typeof ordersEnvelope._output;error?:string;version:number}|null>(null);
  useEffect(()=>{
    const controller=new AbortController();const ticket=++generation.current;
    api(`/orders?page=${page}&per_page=10`,ordersEnvelope,{signal:controller.signal}).then(data=>{if(ticket===generation.current&&!controller.signal.aborted)setResult({owner,page,data,version});}).catch(error=>{if(ticket===generation.current&&!controller.signal.aborted)setResult({owner,page,error:readErrorMessage(error,'tus solicitudes'),version});});
    return()=>controller.abort();
  },[api,owner,page,version]);
  const visible=result?.owner===owner&&result?.page===page?result:null;const list=visible?.data;
  const rows=list?.data??[];const recent=page===1?rows[0]:null;const previous=recent?rows.slice(1):rows;
  const close=()=>{if(openedHere.current===id){openedHere.current=null;router.back();return;}const query=new URLSearchParams(params.toString());query.delete('id');router.replace(`/cuenta/pedidos/${query.size?`?${query}`:''}`,{scroll:false});};
  return <section ref={historyRef} tabIndex={-1} className="order-history" aria-label="Historial de solicitudes">
    <div className="history-toolbar"><p>Historial de pedidos · Acompaña el recorrido y estado de cada solicitud.</p><button className="customer-button" disabled={!visible||visible.version!==version} onClick={()=>setVersion(v=>v+1)}>{!visible||visible.version!==version?'Consultando…':'Actualizar solicitudes'}</button></div>
    {!visible&&<div className="history-list-loading" role="status"><span className="history-loading-line" aria-hidden="true"/><p>Estamos preparando tu historial…</p></div>}
    {visible?.error&&<div className="history-notice"><p role="alert">{visible.error}</p><button className="customer-button" onClick={()=>setVersion(v=>v+1)}>Volver a consultar</button></div>}
    {list&&<>
      {recent&&<HistoryCard order={recent} recent page={page} onOpen={value=>{openedHere.current=value;}}/>}
      {!!previous.length&&<section className="history-previous"><h2>{page===1?'Solicitudes anteriores':'Tu historial'}</h2>{previous.map(order=><HistoryCard key={order.id} order={order} recent={false} page={page} onOpen={value=>{openedHere.current=value;}}/>)}</section>}
      {!rows.length&&(list.meta.total===0?<section className="history-empty"><h2>Tu historia con FORCÉ acaba de comenzar.</h2><p>Cuando registres tu primera solicitud, podrás acompañar su recorrido desde aquí.</p><Link className="customer-button" href="/catalogo/">Explorar la colección</Link></section>:<section className="history-notice"><p>Esta página no tiene solicitudes para mostrar.</p><Link href="/cuenta/pedidos/">Volver al inicio del historial</Link></section>)}
      {list.meta.last_page>1&&<nav className="history-pagination" aria-label="Páginas de pedidos">{page>1?<Link className="customer-button" href={`/cuenta/pedidos/?page=${page-1}`}>Anterior</Link>:<span/>}<span aria-current="page">Página {page} de {list.meta.last_page}</span>{page<list.meta.last_page?<Link className="customer-button" href={`/cuenta/pedidos/?page=${page+1}`}>Siguiente</Link>:<span/>}</nav>}
    </>}
    {id!==null&&<CustomerOrderSheet key={`${owner}:${id}`} id={id} close={close} returnFocus={()=>historyRef.current} changed={()=>setVersion(v=>v+1)}/>}
  </section>;
}
