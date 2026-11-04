import type {
  AdminIdentity,
  AdminOrder,
  DashboardData,
  Envelope,
  OrdersPage,
  OrdersQuery,
  OrderStatus,
  PaymentStatus,
} from "./contracts";

export { ApiError as StudioApiError, apiRequest } from "@/lib/http";
import { apiRequest } from "@/lib/http";
// No endpoint is fetched until invoked by an authorized consumer.
export interface StudioApi {
  dashboard(signal?: AbortSignal): Promise<Envelope<DashboardData>>;
  orders(query?: OrdersQuery, signal?: AbortSignal): Promise<OrdersPage>;
  order(id: string, signal?: AbortSignal): Promise<Envelope<AdminOrder>>;
  status(
    id: string,
    status: OrderStatus,
    signal?: AbortSignal,
  ): Promise<Envelope<AdminOrder>>;
  paymentStatus(
    id: string,
    status: PaymentStatus,
    signal?: AbortSignal,
  ): Promise<Envelope<AdminOrder>>;
}
export const fetchAdminIdentity = (token: string, signal: AbortSignal) =>
  apiRequest<Envelope<AdminIdentity>>("/admin/me", token, { signal });

