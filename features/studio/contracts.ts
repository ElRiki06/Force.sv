export interface Envelope<T> {
  data: T;
}
export interface AdminIdentity {
  user_id: string;
  is_admin: true;
  is_demo: true;
}
export type OrderStatus =
  "new" | "contacted" | "confirmed" | "shipped" | "delivered" | "cancelled";
export type PaymentStatus = "unverified" | "pending" | "verified";
export interface OrderItem {
  id: string;
  product_id: string;
  product_name: string;
  variant_id: string;
  color: string;
  shoe_size: string;
  quantity: number;
  unit_price: string;
  line_total: string;
}
export interface AdminOrder {
  cancellation?: import('@/lib/order-cancellation').Cancellation;
  id: string;
  reference: string;
  is_demo: true;
  notice?: string;
  contact: { name: string; email: string };
  delivery: {
    department: string;
    municipality: string;
    address: string;
    notes: string | null;
  };
  currency: "USD";
  subtotal: string;
  shipping: { status: "pending_confirmation"; amount: null };
  status: OrderStatus;
  payment_status: PaymentStatus;
  created_at: string | null;
  updated_at: string | null;
  items?: OrderItem[];
}
export interface DashboardData {
  is_demo: true;
  notice?: string;
  requests: number;
  by_status: Partial<Record<OrderStatus, number>> | [];
  by_payment_status: Partial<Record<PaymentStatus, number>> | [];
  requested_subtotal: string;
  currency: "USD";
}
export interface OrdersQuery {
  status?: OrderStatus;
  payment_status?: PaymentStatus;
  reference?: string;
  sort?: "created_at" | "-created_at" | "subtotal" | "-subtotal";
  page?: number;
  per_page?: number;
}
export interface OrdersPage extends Envelope<AdminOrder[]> {
  meta: {
    is_demo: true;
    page: number;
    per_page: number;
    total: number;
    last_page: number;
  };
}
