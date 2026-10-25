import { studioConfig } from "./config";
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

export class StudioApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    public fields?: Record<string, string[]>,
  ) {
    super(code);
  }
}
export async function apiRequest<T>(
  path: string,
  token: string,
  options: {
    signal?: AbortSignal;
    method?: "GET" | "PATCH";
    body?: unknown;
  } = {},
): Promise<T> {
  const config = studioConfig();
  if (!config) throw new StudioApiError(0, "configuration");
  let response: Response;
  try {
    response = await fetch(`${config.apiUrl}${path}`, {
      method: options.method ?? "GET",
      signal: options.signal
        ? AbortSignal.any([options.signal, AbortSignal.timeout(15000)])
        : AbortSignal.timeout(15000),
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new StudioApiError(0, "network");
  }
  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const failure = json as {
      error?: { code?: string; fields?: Record<string, string[]> };
    } | null;
    throw new StudioApiError(
      response.status,
      failure?.error?.code ?? "request_failed",
      failure?.error?.fields,
    );
  }
  if (!json || typeof json !== "object" || !("data" in json))
    throw new StudioApiError(502, "invalid_response");
  return json as T;
}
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
