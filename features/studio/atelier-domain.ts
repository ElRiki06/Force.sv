import type { OrderStatus, PaymentStatus } from "./contracts";

// Mirrors Laravel enums. The server always revalidates against its locked current row.
export const commercialTransitions: Record<
  OrderStatus,
  readonly OrderStatus[]
> = {
  new: ["contacted", "cancelled"],
  contacted: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};
export const paymentTransitions: Record<
  PaymentStatus,
  readonly PaymentStatus[]
> = {
  unverified: ["pending"],
  pending: ["verified"],
  verified: [],
};
export const atelierPaymentLabels: Record<PaymentStatus, string> = {
  unverified: "Sin verificar",
  pending: "Pendiente de verificación",
  verified: "Verificado",
};
export type OrderTransition =
  | { kind: "status"; value: OrderStatus }
  | { kind: "payment"; value: PaymentStatus };
export const validOrderId = (id: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
export function orderDetailHref(id: string, search = "") {
  const params = new URLSearchParams(search);
  params.set("pedido", id);
  return `/admin/pedidos/?${params}`;
}
export function formatAtelierDate(value: string | null) {
  return value && Number.isFinite(Date.parse(value))
    ? new Intl.DateTimeFormat("es-SV", {
        dateStyle: "long",
        timeStyle: "short",
        timeZone: "America/El_Salvador",
      }).format(new Date(value))
    : "Fecha no disponible";
}
