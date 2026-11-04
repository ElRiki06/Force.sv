import type { CustomerOrder } from './contracts';
import { productRepository } from '@/services/catalog/product-repository';

export const statusGuidance:Record<CustomerOrder['status'],string>={
  new:'Tu solicitud está registrada. FORCÉ aún no la ha marcado como contactada.',
  contacted:'FORCÉ marcó tu solicitud como contactada. Revisa los detalles que has compartido.',
  confirmed:'Tu solicitud está confirmada. El envío todavía no está marcado como realizado.',
  shipped:'FORCÉ marcó tu solicitud como enviada. Consulta aquí sus datos registrados.',
  delivered:'Tu solicitud está marcada como entregada. Sus detalles siguen disponibles para ti.',
  cancelled:'Esta solicitud está cancelada. Conservamos sus detalles para que puedas consultarlos.',
};
export function cancellationExplanation(order:CustomerOrder){
  if(order.status==='cancelled')return 'Esta solicitud ya está cancelada.';
  if(order.status==='shipped'||order.status==='delivered')return 'Esta solicitud ya fue marcada como enviada o entregada y no se puede cancelar desde aquí.';
  if(order.payment_status==='verified')return 'El pago fue marcado como verificado. Esta solicitud ya no se puede cancelar desde aquí.';
  return 'La cancelación en línea no está disponible para esta solicitud.';
}
export function historicPhoto(item:NonNullable<CustomerOrder['items']>[number]){
  const product=productRepository.getProductById(item.product_id);
  const variant=product?.variants.find(v=>v.id===item.variant_id&&v.size===item.shoe_size);
  const color=product?.colors.find(c=>c.id===variant?.colorId&&c.name.toLocaleLowerCase('es')===item.color.toLocaleLowerCase('es'));
  return color?.photos[0]??null;
}
export const orderDate=(value:string|null)=>value&&Number.isFinite(Date.parse(value))?new Intl.DateTimeFormat('es-SV',{dateStyle:'long',timeZone:'America/El_Salvador'}).format(new Date(value)):'Fecha no disponible';
export const orderMoney=(value:string)=>new Intl.NumberFormat('es-SV',{style:'currency',currency:'USD'}).format(Number(value));
