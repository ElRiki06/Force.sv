import { z } from 'zod';

export const cancellationReasons = {
  change_selection: 'Quiero cambiar mi selección',
  change_delivery: 'Necesito cambiar la entrega',
  registered_by_mistake: 'La registré por error',
  no_longer_needed: 'Ya no la necesito',
  other: 'Otro motivo',
} as const;
export const reasonCode = z.enum(['change_selection','change_delivery','registered_by_mistake','no_longer_needed','other']);
export const cancellationSchema = z.object({can_cancel:z.boolean(),reason:reasonCode.nullable(),comment:z.string().max(500).nullable(),cancelled_at:z.string().nullable()});
export type Cancellation = z.infer<typeof cancellationSchema>;
export const cancellationInput = z.object({reason:reasonCode,comment:z.string().trim().max(500,'Puedes escribir hasta 500 caracteres.').nullable()}).strict().superRefine((value,ctx)=>{
  if(value.reason==='other'&&!value.comment)ctx.addIssue({code:'custom',path:['comment'],message:'Cuéntanos el motivo para poder continuar.'});
});
