import { z } from "zod";
import { cancellationSchema } from '@/lib/order-cancellation';

export const phone = z.string().regex(/^\+[1-9][0-9]{7,14}$/, "Incluye el código de país, por ejemplo +50370000000.");
export const profileInput = z.object({ full_name: z.string().trim().min(1, "Cuéntanos tu nombre para continuar.").min(2, "Escribe al menos 2 caracteres para tu nombre.").max(120, "Tu nombre puede tener hasta 120 caracteres."), phone: phone.nullable() }).strict();
export const addressInput = z.object({
  label: z.string().trim().min(1, "Dale un nombre a esta dirección, como Casa o Trabajo.").max(60, "El nombre de tu dirección puede tener hasta 60 caracteres."),
  department: z.string().trim().min(1, "Selecciona tu departamento para continuar.").min(2, "Revisa el departamento seleccionado.").max(100, "El departamento puede tener hasta 100 caracteres."),
  municipality: z.string().trim().min(1, "Selecciona tu municipio para preparar tu entrega.").min(2, "Revisa el municipio seleccionado.").max(100, "El municipio puede tener hasta 100 caracteres."),
  address: z.string().trim().min(1, "Cuéntanos la dirección donde recibiremos tu selección.").min(3, "Añade un poco más de detalle a tu dirección (al menos 3 caracteres).").max(500, "Tu dirección puede tener hasta 500 caracteres."),
  notes: z.string().max(500, "Las indicaciones pueden tener hasta 500 caracteres.").nullable(), is_default: z.boolean(),
}).strict();
const timestamps = { created_at: z.string().nullable(), updated_at: z.string().nullable() };
export const customerEnvelope = z.object({ data: z.object({ user_id: z.uuid(), email: z.email(), email_verified: z.boolean(), profile_complete: z.boolean(), profile: profileInput.extend(timestamps).nullable() }) });
export const address = addressInput.extend({ id: z.uuid(), ...timestamps });
export const addressEnvelope = z.object({ data: address });
export const addressesEnvelope = z.object({ data: z.array(address) });
const money = z.string().regex(/^\d+\.\d{2}$/);
export const order = z.object({
  id: z.uuid(), reference: z.string().regex(/^(FRC|DEMO)-/), is_demo: z.literal(true), notice: z.string().optional(),
  contact: z.object({ name: z.string(), email: z.email(), phone: z.string().optional() }),
  delivery: addressInput.pick({ department: true, municipality: true, address: true, notes: true }),
  currency: z.literal("USD"), subtotal: money,
  shipping: z.object({ status: z.literal("pending_confirmation"), amount: z.null() }),
  status: z.enum(["new", "contacted", "confirmed", "shipped", "delivered", "cancelled"]),
  cancellation: cancellationSchema.optional(),
  payment_status: z.enum(["unverified", "pending", "verified"]), ...timestamps,
  items: z.array(z.object({ id:z.uuid(), product_id:z.string(), product_name:z.string(), variant_id:z.string(), color:z.string(), shoe_size:z.string(), quantity:z.number().int().min(1), unit_price:money, line_total:money })).optional(),
});
export const orderEnvelope = z.object({data: order.extend({items: order.shape.items.unwrap().min(1)}), meta: z.object({is_demo:z.literal(true),replayed:z.boolean()}).optional()});
export const ordersEnvelope = z.object({data:z.array(order),meta:z.object({is_demo:z.literal(true),page:z.number().int().positive(),per_page:z.number().int().positive(),total:z.number().int().nonnegative(),last_page:z.number().int().positive()})});
export type Customer = z.infer<typeof customerEnvelope>["data"];
export type Address = z.infer<typeof address>;
export type CustomerOrder = z.infer<typeof order>;
export const statusLabels = {new:"Recibida",contacted:"Contactada",confirmed:"Confirmada",shipped:"Enviada",delivered:"Entregada",cancelled:"Cancelada"};
export const paymentLabels = {unverified:"Sin verificar",pending:"Pendiente",verified:"Verificado"};
export function safeReturn(value: string | null | undefined) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u0020\u007f]/.test(value)) return "/cuenta/";
  const path = value.split(/[?#]/, 1)[0];
  // Reject encoded path separators/dot segments instead of normalizing them.
  if (path.includes("%") || path.split("/").some(part => part === "." || part === "..")) return "/cuenta/";
  const allowed = /^(?:\/|\/catalogo(?:\/[a-z0-9-]+)?\/?|\/producto\/[a-z0-9-]+\/?|\/preguntas-frecuentes\/?|\/pedido\/?|\/cuenta(?:\/(?:direcciones|pedidos))?\/?)$/;
  return allowed.test(path) ? value : "/cuenta/";
}
