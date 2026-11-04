"use client";
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import { motion, useReducedMotion } from 'motion/react';
import { z } from 'zod';
import { CheckoutDialog } from '@/features/order/checkout-dialog';
import { currentSession, useSession } from '@/lib/auth/session';
import { cancellationInput, cancellationReasons } from '@/lib/order-cancellation';
import { ApiError } from '@/lib/http';
import { useCustomerApi, readErrorMessage } from './api';
import { orderEnvelope, statusLabels, paymentLabels, type CustomerOrder } from './contracts';
import { cancellationExplanation, historicPhoto, orderDate, orderMoney, statusGuidance } from './history-domain';
import '@/features/order/editor.css';

const path=['new','contacted','confirmed','shipped','delivered'] as const;
type CancelBody=z.infer<typeof cancellationInput>;
function OrderBody({order}:{order:CustomerOrder}){
  return <>
    <section className="history-status"><p className="history-caption">Estado actual</p><h3>{statusLabels[order.status]}</h3><p>{statusGuidance[order.status]}</p><p className="history-reference" translate="no">{order.reference}</p><time dateTime={order.created_at??undefined}>{orderDate(order.created_at)}</time></section>
    {order.status!=='cancelled'&&<section className="history-journey"><h3>El recorrido de tu solicitud</h3><p>Señalamos el estado actual; no es un registro de fechas de cada etapa.</p><ol>{path.map(status=><li key={status} aria-current={status===order.status?'step':undefined}><span aria-hidden="true"/>{statusLabels[status]}{status===order.status&&<small>Estado actual</small>}</li>)}</ol></section>}
    {order.cancellation?.cancelled_at&&<section className="history-cancel-record"><h3>Cancelación registrada</h3><p>{order.cancellation.reason?cancellationReasons[order.cancellation.reason]:'Motivo no disponible'}</p>{order.cancellation.comment&&<p>{order.cancellation.comment}</p>}<p>{orderDate(order.cancellation.cancelled_at)}</p></section>}
    <section className="history-products"><h3>Los artículos de tu solicitud</h3>{order.items?.map(item=>{const photo=historicPhoto(item);return <article key={item.id} className="history-product">{photo?<Image src={photo.src} alt={`${item.product_name}, ${item.color}`} width={76} height={100} style={{width:76,height:100,objectFit:'cover'}}/>:<div className="history-photo-placeholder" role="img" aria-label="Fotografía no disponible">FORCÉ</div>}<div><h4>{item.product_name}</h4><p>{item.color} · Talla {item.shoe_size}</p><p>{item.quantity} {item.quantity===1?'par':'pares'} · {orderMoney(item.unit_price)} por par</p><strong>{orderMoney(item.line_total)}</strong></div></article>;})}</section>
    <div className="history-personal"><section><h3>Contacto registrado</h3><p>{order.contact.name}<br/>{order.contact.email}{order.contact.phone&&<><br/>{order.contact.phone}</>}</p></section><section><h3>Entrega registrada</h3><p>{order.delivery.address}<br/>{order.delivery.municipality}, {order.delivery.department}</p>{order.delivery.notes&&<p>{order.delivery.notes}</p>}</section></div>
    <section className="history-amounts"><dl><div><dt>Subtotal de artículos</dt><dd>{orderMoney(order.subtotal)}</dd></div><div><dt>Coste de envío</dt><dd>Pendiente de confirmar</dd></div><div><dt>Verificación administrativa del pago</dt><dd>{paymentLabels[order.payment_status]}</dd></div></dl><p>Esta solicitud se encuentra registrada en el sistema. El despacho se programa tras la validación administrativa del comprobante de pago.</p></section>
  </>;
}
export function CustomerOrderSheet({id,close,changed,returnFocus}:{id:string;close:()=>void;changed:()=>void;returnFocus?:()=>HTMLElement|null}){
  const api=useCustomerApi();const {session}=useSession();const owner=session?.user.id;const reduced=useReducedMotion();
  const [order,setOrder]=useState<CustomerOrder|null>(null);const [loading,setLoading]=useState(true);const [error,setError]=useState('');const [notice,setNotice]=useState('');
  const [stage,setStage]=useState<'detail'|'reason'|'confirm'>('detail');const [reason,setReason]=useState('');const [comment,setComment]=useState('');const [fieldError,setFieldError]=useState('');
  const [busy,setBusy]=useState(false);const [uncertain,setUncertain]=useState(false);const [retryAllowed,setRetryAllowed]=useState(false);
  const [confirmedBody,setConfirmedBody]=useState<CancelBody|null>(null);
  const generation=useRef(0);const controller=useRef<AbortController|null>(null);const mounted=useRef(true);const lock=useRef(false);const body=useRef<CancelBody|null>(null);const noteId=useId();const commentRef=useRef<HTMLTextAreaElement>(null);const reasonRef=useRef<HTMLSelectElement>(null);
  const alive=useCallback(()=>mounted.current&&currentSession().session?.user.id===owner,[owner]);
  const read=useCallback(async(ticket=++generation.current)=>{
    if(!z.uuid().safeParse(id).success)throw new ApiError(404,'invalid_id');
    controller.current?.abort();const request=new AbortController();controller.current=request;
    const result=await api(`/orders/${id}`,orderEnvelope,{signal:request.signal});
    if(!alive()||request.signal.aborted||ticket!==generation.current)throw new DOMException('Obsolete request','AbortError');
    if(result.data.id!==id)throw new ApiError(502,'invalid_response');
    return result.data;
  },[api,id,alive]);
  useEffect(()=>{
    mounted.current=true;let active=true;
    void read().then(value=>{if(active&&alive())setOrder(value);}).catch(e=>{if(active&&alive()&&!(e instanceof DOMException&&e.name==='AbortError'))setError(readErrorMessage(e,'esta solicitud'));}).finally(()=>{if(active&&alive())setLoading(false);});
    return()=>{active=false;mounted.current=false;controller.current?.abort();};
  },[read,alive]);
  async function refresh(){
    if(lock.current)return;setLoading(true);setError('');const ticket=++generation.current;
    try{const value=await read(ticket);if(alive()&&ticket===generation.current)setOrder(value);}catch(e){if(alive()&&ticket===generation.current&&!(e instanceof DOMException&&e.name==='AbortError'))setError(readErrorMessage(e,'esta solicitud'));}finally{if(alive()&&ticket===generation.current)setLoading(false);}
  }
  async function recover(){
    setError('');const value=await read();if(!alive())return;
    setOrder(value);setStage('detail');
    if(value.status==='cancelled'){setUncertain(false);setRetryAllowed(false);setNotice(value.cancellation?.reason===body.current?.reason&&value.cancellation?.comment===body.current?.comment?'Tu solicitud fue cancelada.':'Esta solicitud ya está cancelada. Revisa el motivo registrado.');changed();}
    else if(value.cancellation?.can_cancel){setUncertain(true);setRetryAllowed(true);setNotice('Consultamos el estado actual. Conservamos el mismo motivo para comprobar o repetir únicamente esta cancelación.');}
    else{setUncertain(false);setRetryAllowed(false);setNotice('La cancelación no se aplicó. El estado actual ya no permite cancelar esta solicitud.');}
  }
  async function send(){
    if(lock.current||!body.current)return;lock.current=true;setBusy(true);setError('');
    try{
      const result=await api(`/orders/${id}/cancel`,orderEnvelope,{method:'PATCH',body:body.current});
      if(!alive())return;
      if(result.data.id!==id||result.data.status!=='cancelled'||result.data.cancellation?.reason!==body.current.reason||result.data.cancellation?.comment!==body.current.comment)throw new ApiError(502,'invalid_response');
      setOrder(result.data);setNotice('Tu solicitud fue cancelada.');setStage('detail');setUncertain(false);setRetryAllowed(false);changed();
    }catch(e){
      if(!alive())return;
      if(e instanceof ApiError&&(e.status===0||e.status>=500||e.status===409)){
        setUncertain(true);setRetryAllowed(false);setStage('detail');setNotice('Estamos comprobando el estado de tu solicitud.');
        try{await recover();}catch{if(alive())setError('No pudimos comprobar el resultado. Conservamos el motivo; consulta el estado antes de volver a intentar.');}
      }else{
        setError(e instanceof ApiError&&e.status===422?'Revisa el motivo y el comentario antes de continuar.':readErrorMessage(e,'esta solicitud'));
        if(e instanceof ApiError&&e.status===422)setStage('reason');
      }
    }finally{lock.current=false;if(alive())setBusy(false);}
  }
  const requestClose=()=>{if(!busy)close();};
  const title=loading?'Preparando tu solicitud':stage==='reason'?'Cuéntanos por qué':stage==='confirm'?'¿Cancelamos esta solicitud?':'Detalle de tu solicitud';
  return <CheckoutDialog title={title} wide={!loading} closeDisabled={busy} onClose={requestClose} returnFocus={returnFocus}>
    {loading?<div className="history-centred-loading" role="status" aria-live="polite"><span className="history-loading-line" aria-hidden="true"/><p>Estamos preparando tu solicitud…</p></div>:<>
      <motion.div className="checkout-dialog-body history-sheet-body" initial={{opacity:reduced?1:0}} animate={{opacity:1}} transition={{duration:reduced?0:.22}}>
        {error&&<p className="history-notice customer-error" role="alert">{error}</p>}{notice&&<p className="history-notice" role="status">{notice}</p>}
        {stage==='detail'?order?<><OrderBody order={order}/>{!order.cancellation?.can_cancel&&!uncertain&&<p className="history-cancel-explanation">{cancellationExplanation(order)}</p>}</>:<p>No pudimos mostrar esta solicitud. Puedes volver a consultarla o regresar a tu historial.</p>:<>
          <p className="history-reference" translate="no">{order?.reference}</p>
          {stage==='reason'?<><p>Queremos conocer el motivo. Cancelar conserva la solicitud en tu historial; no elimina sus detalles ni genera un reembolso.</p><label htmlFor={`${noteId}-reason`}>Motivo de cancelación</label><select ref={reasonRef} id={`${noteId}-reason`} value={reason} onChange={e=>{setReason(e.target.value);setFieldError('');}} aria-invalid={!!fieldError&&!reason} aria-describedby={`${noteId}-error`}><option value="">Elige un motivo</option>{Object.entries(cancellationReasons).map(([value,label])=><option value={value} key={value}>{label}</option>)}</select><label htmlFor={`${noteId}-comment`}>{reason==='other'?'Cuéntanos el motivo':'Comentario adicional (opcional)'}</label><textarea ref={commentRef} id={`${noteId}-comment`} value={comment} maxLength={500} rows={4} onChange={e=>setComment(e.target.value)} aria-invalid={!!fieldError&&reason==='other'} aria-describedby={`${noteId}-error`}/><small id={`${noteId}-error`}>{fieldError||`${comment.length}/500 caracteres`}</small></>:<><p>Tu solicitud quedará cancelada y seguirá disponible en el historial. Esta acción no se puede deshacer desde tu cuenta.</p><h3>Motivo</h3><p>{confirmedBody?cancellationReasons[confirmedBody.reason]:''}</p>{comment&&<p>{comment}</p>}</>}
        </>}
      </motion.div>
      <footer className="checkout-dialog-actions history-sheet-actions">
        {stage==='detail'?<><button className="customer-button" disabled={busy} onClick={requestClose}>Volver a mis solicitudes</button><button className="customer-button" disabled={busy} onClick={()=>void refresh()}>Actualizar información</button>{order&&<button className="customer-button" disabled={busy} onClick={async()=>{try{await navigator.clipboard.writeText(order.reference);if(alive())setNotice('Referencia copiada.');}catch{if(alive())setNotice('Puedes seleccionar la referencia y copiarla manualmente.');}}}>Copiar referencia</button>}{uncertain?<><button className="customer-button" disabled={busy} onClick={()=>{setBusy(true);void recover().catch(()=>{if(alive())setError('No pudimos consultar el estado. Inténtalo de nuevo.');}).finally(()=>{if(alive())setBusy(false);});}}>Comprobar estado</button>{retryAllowed&&<button className="order-primary" disabled={busy} onClick={()=>void send()}>Reintentar misma cancelación</button>}</>:order?.cancellation?.can_cancel&&<button className="customer-button history-cancel-button" disabled={busy} onClick={()=>{setStage('reason');setError('');setNotice('');}}>Cancelar solicitud</button>}</>:<><button className="customer-button" disabled={busy} onClick={()=>{setStage('detail');setError('');setFieldError('');}}>Conservar solicitud</button>{stage==='reason'?<button className="order-primary" onClick={()=>{const parsed=cancellationInput.safeParse({reason,comment:comment.trim()||null});if(!parsed.success){setFieldError(!reason?'Elige un motivo para continuar.':'Cuéntanos el motivo para poder continuar.');(!reason?reasonRef.current:commentRef.current)?.focus();return;}body.current=parsed.data;setConfirmedBody(parsed.data);setStage('confirm');}}>Revisar cancelación</button>:<button className="order-primary" disabled={busy} onClick={()=>void send()}>{busy?'Cancelando…':'Confirmar cancelación'}</button>}</>}
      </footer>
    </>}
  </CheckoutDialog>;
}
