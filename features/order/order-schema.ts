import { z } from "zod";
import { demoLocations } from "@/data/order-locations";
export const orderDetailsSchema = z.object({
  name: z.string().trim().min(3, "Escribe un nombre de al menos 3 caracteres.").max(80),
  email: z.email("Escribe un correo válido."),
  department: z.string().refine(v => Object.hasOwn(demoLocations, v), "Elige un departamento."),
  municipality: z.string().min(1, "Elige un municipio."),
  address: z.string().trim().min(10, "Escribe una dirección de al menos 10 caracteres.").max(240),
  notes: z.string().max(400, "Máximo 400 caracteres."),
}).refine(v => demoLocations[v.department]?.includes(v.municipality), { path: ["municipality"], message: "Elige un municipio del departamento seleccionado." });
export type OrderDetails = z.infer<typeof orderDetailsSchema>;
export const orderRequestSchema = z.object({ details: orderDetailsSchema, items: z.array(z.object({ productId: z.string(), variantId: z.string(), quantity: z.number().int().min(1).max(99) })).min(1) });
export type OrderRequest = z.infer<typeof orderRequestSchema>;
export interface OrderLine { productId: string; variantId: string; name: string; category: string; color: string; size: string; photo: string; quantity: number; unitPriceCents: number; subtotalCents: number }
export interface OrderConfirmation { id: string; simulated: true; lines: OrderLine[]; subtotalCents: number; shipping: "pending" }

