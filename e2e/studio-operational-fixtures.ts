import { expect, type Page } from "@playwright/test";
import type {
  AdminOrder,
  DashboardData,
  OrdersPage,
} from "../features/studio/contracts";

export const testAdminId = "9a442e01-884c-45da-9f48-d6bb48440f6c";
export const fixtureOrders: AdminOrder[] = Array.from(
  { length: 29 },
  (_, index) => ({
    id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
    reference: `DEMO-TEST-${String(index + 1).padStart(3, "0")}`,
    is_demo: true,
    notice: "DEMO request. No real purchase, payment or inventory reservation.",
    contact: {
      name: `Cliente de prueba ${index + 1}`,
      email: `test${index + 1}@example.com`,
    },
    delivery: {
      department: "San Salvador",
      municipality: "San Salvador Centro",
      address: "Dirección de prueba",
      notes: null,
    },
    currency: "USD",
    subtotal: (20 + index * 3.25).toFixed(2),
    shipping: { status: "pending_confirmation", amount: null },
    status: [
      "new",
      "contacted",
      "confirmed",
      "shipped",
      "delivered",
      "cancelled",
    ][index % 6] as AdminOrder["status"],
    payment_status: ["unverified", "pending", "verified"][
      index % 3
    ] as AdminOrder["payment_status"],
    created_at: new Date(Date.UTC(2026, 9, index + 1, 12)).toISOString(),
    updated_at: new Date(Date.UTC(2026, 9, index + 1, 12)).toISOString(),
  }),
);
export function dashboardFixture(orders = fixtureOrders): {
  data: DashboardData;
} {
  const by_status: Partial<Record<AdminOrder["status"], number>> = {};
  const by_payment_status: Partial<
    Record<AdminOrder["payment_status"], number>
  > = {};
  for (const order of orders) {
    by_status[order.status] = (by_status[order.status] ?? 0) + 1;
    by_payment_status[order.payment_status] =
      (by_payment_status[order.payment_status] ?? 0) + 1;
  }
  return {
    data: {
      requests: orders.length,
      by_status,
      by_payment_status,
      requested_subtotal:
        orders
          .reduce(
            (sum, order) => sum + Math.round(Number(order.subtotal) * 100),
            0,
          )
          .toFixed(0)
          .replace(/(\d{2})$/, ".$1") || "0",
      is_demo: true,
      notice: "DEMO requests, not sales or revenue.",
      currency: "USD",
    },
  };
}
export function listFixture(
  params: URLSearchParams,
  source = fixtureOrders,
): OrdersPage {
  let orders = source.filter(
    (order) =>
      (!params.get("status") || order.status === params.get("status")) &&
      (!params.get("payment_status") ||
        order.payment_status === params.get("payment_status")) &&
      (!params.get("reference") ||
        order.reference.startsWith(params.get("reference")!)),
  );
  const sort = params.get("sort") ?? "-created_at";
  orders = orders.toSorted((a, b) => {
    const result = sort.includes("subtotal")
      ? Number(a.subtotal) - Number(b.subtotal)
      : Date.parse(a.created_at!) - Date.parse(b.created_at!);
    return sort.startsWith("-") ? -result : result;
  });
  const page = Number(params.get("page") ?? 1),
    per_page = Number(params.get("per_page") ?? 20),
    total = orders.length;
  return {
    data: orders.slice((page - 1) * per_page, page * per_page),
    meta: {
      is_demo: true,
      page,
      per_page,
      total,
      last_page: Math.max(1, Math.ceil(total / per_page)),
    },
  };
}
export async function operationalMocks(page: Page, orders = fixtureOrders) {
  const calls: URL[] = [];
  await page.route("**/auth/v1/**", async (route) => {
    if (route.request().url().includes("logout"))
      return route.fulfill({ status: 204 });
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const encode = (value: unknown) =>
      Buffer.from(JSON.stringify(value)).toString("base64url");
    return route.fulfill({
      json: {
        access_token: `${encode({ alg: "HS256" })}.${encode({ sub: testAdminId, aud: "authenticated", role: "authenticated", exp })}.test`,
        refresh_token: "test-refresh",
        expires_at: exp,
        expires_in: 3600,
        token_type: "bearer",
        user: {
          id: testAdminId,
          email: "studio@example.com",
          aud: "authenticated",
          role: "authenticated",
          app_metadata: {},
          user_metadata: {},
          created_at: "2026-01-01T00:00:00Z",
        },
      },
    });
  });
  await page.route("**/api/v1/admin/**", (route) => {
    const url = new URL(route.request().url());
    calls.push(url);
    expect(route.request().method()).toBe("GET");
    expect(route.request().headers().authorization).toMatch(/^Bearer /);
    if (url.pathname.endsWith("/me"))
      return route.fulfill({
        json: { data: { user_id: testAdminId, is_admin: true, is_demo: true } },
      });
    if (url.pathname.endsWith("/dashboard"))
      return route.fulfill({ json: dashboardFixture(orders) });
    if (url.pathname.endsWith("/orders"))
      return route.fulfill({ json: listFixture(url.searchParams, orders) });
    throw new Error("Unexpected administrative endpoint");
  });
  return calls;
}
export async function signInStudio(page: Page, path = "/admin/dashboard/") {
  await page.goto(path);
  await page
    .getByLabel("Correo electrónico", { exact: true })
    .fill("studio@example.com");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("testing-only-password");
  await page
    .getByRole("button", { name: "Entrar al Studio", exact: true })
    .click();
  await expect(page.locator(".studio-content")).toBeVisible();
}
