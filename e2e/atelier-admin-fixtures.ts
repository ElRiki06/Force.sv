import { expect, type Page } from "@playwright/test";
import { fixtureOrders, operationalMocks } from "./studio-operational-fixtures";
import type {
  AdminOrder,
  OrderStatus,
  PaymentStatus,
} from "../features/studio/contracts";
import {
  commercialTransitions,
  paymentTransitions,
} from "../features/studio/atelier-domain";

export async function atelierMocks(page: Page) {
  const orders: AdminOrder[] = structuredClone(fixtureOrders).map((order) => ({
    ...order,
    items: [
      {
        id: order.id,
        product_id: "martina",
        product_name: "Martina",
        variant_id: "martina-demo",
        color: "Taupe",
        shoe_size: "7",
        quantity: 1,
        unit_price: order.subtotal,
        line_total: order.subtotal,
      },
    ],
  }));
  const reads = await operationalMocks(page, orders);
  const writes: { path: string; body: Record<string, string> }[] = [];
  let failure: number | "network" | null = null;
  let hold: Promise<void> | null = null;
  await page.route("**/api/v1/admin/orders/**", async (route) => {
    const url = new URL(route.request().url());
    const parts = url.pathname.split("/");
    const id = parts[5];
    const action = parts[6];
    const order = orders.find((order) => order.id === id);
    expect(route.request().headers().authorization).toMatch(/^Bearer /);
    if (!order)
      return route.fulfill({
        status: 404,
        json: { error: { code: "not_found" } },
      });
    if (route.request().method() === "GET") {
      reads.push(url);
      return route.fulfill({ json: { data: order } });
    }
    expect(route.request().method()).toBe("PATCH");
    const body = route.request().postDataJSON() as Record<string, string>;
    writes.push({ path: url.pathname, body });
    expect(Object.keys(body)).toEqual([
      action === "status" ? "status" : "payment_status",
    ]);
    if (hold) await hold;
    if (failure === "network") return route.abort("failed");
    if (failure)
      return route.fulfill({
        status: failure,
        json: {
          error: {
            code: "request_failed",
            fields:
              failure === 422 ? { status: ["Invalid status"] } : undefined,
          },
        },
      });
    if (action === "status") {
      const next = body.status as OrderStatus;
      if (!commercialTransitions[order.status].includes(next))
        return route.fulfill({
          status: 409,
          json: { error: { code: "conflict" } },
        });
      order.status = next;
    } else if (action === "payment-status") {
      const next = body.payment_status as PaymentStatus;
      if (!paymentTransitions[order.payment_status].includes(next))
        return route.fulfill({
          status: 409,
          json: { error: { code: "conflict" } },
        });
      order.payment_status = next;
    } else throw new Error("Unexpected endpoint");
    return route.fulfill({ json: { data: order } });
  });
  return {
    orders,
    reads,
    writes,
    fail: (value: typeof failure) => {
      failure = value;
    },
    hold: (value: Promise<void> | null) => {
      hold = value;
    },
  };
}
