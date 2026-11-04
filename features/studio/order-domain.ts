import type { OrdersQuery, OrderStatus, PaymentStatus } from "./contracts";

export const orderLabels: Record<OrderStatus, string> = {
  new: "Nuevo",
  contacted: "Contactado",
  confirmed: "Confirmado",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
};
export const paymentLabels: Record<PaymentStatus, string> = {
  unverified: "Sin verificar",
  pending: "Pendiente",
  verified: "Verificado",
};
export const sortLabels = {
  "-created_at": "Más recientes",
  created_at: "Más antiguos",
  "-subtotal": "Mayor subtotal",
  subtotal: "Menor subtotal",
} as const;
export const orderStates = Object.keys(orderLabels) as OrderStatus[];
export const paymentStates = Object.keys(paymentLabels) as PaymentStatus[];
export const validReference = (value: string) =>
  value === "" || (/^(FRC|DEMO)-[A-Z0-9-]*$/.test(value) && value.length <= 40);

export function parseOrdersQuery(params: URLSearchParams): {
  query: OrdersQuery;
  invalid: boolean;
} {
  const status = params.get("status") ?? "";
  const payment = params.get("payment_status") ?? "";
  const reference = (params.get("reference") ?? "").trim().toUpperCase();
  const sort = params.get("sort") ?? "-created_at";
  const page = params.get("page") ?? "1";
  const validPage =
    /^\d+$/.test(page) && Number(page) >= 1 && Number(page) <= 10000;
  const validStatus = !status || orderStates.includes(status as OrderStatus);
  const validPayment =
    !payment || paymentStates.includes(payment as PaymentStatus);
  const validSort = Object.hasOwn(sortLabels, sort);
  return {
    query: {
      ...(status && validStatus ? { status: status as OrderStatus } : {}),
      ...(payment && validPayment
        ? { payment_status: payment as PaymentStatus }
        : {}),
      ...(reference && validReference(reference) ? { reference } : {}),
      sort: validSort ? (sort as OrdersQuery["sort"]) : "-created_at",
      page: validPage ? Number(page) : 1,
      per_page: 12,
    },
    invalid:
      !validStatus ||
      !validPayment ||
      !validSort ||
      !validPage ||
      !validReference(reference),
  };
}
export function ordersHref(query: OrdersQuery) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query))
    if (value !== undefined) params.set(key, String(value));
  return `/admin/pedidos/${params.size ? `?${params}` : ""}`;
}
const money = new Intl.NumberFormat("es-SV", {
  style: "currency",
  currency: "USD",
});
export const formatDemoAmount = (value: string) => money.format(Number(value));
const date = new Intl.DateTimeFormat("es-SV", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "America/El_Salvador",
});
export function formatOrderDate(value: string | null) {
  if (!value || !Number.isFinite(Date.parse(value)))
    return "Fecha no disponible";
  return date.format(new Date(value));
}
