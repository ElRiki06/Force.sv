"use client";
import Link from "next/link";
import type { AdminOrder } from "./contracts";
import { formatDemoAmount, formatOrderDate } from "./order-domain";
import { OrderBadge, PaymentBadge } from "./operational-ui";
import { orderDetailHref } from "./atelier-domain";

function Reference({
  order,
  link,
  search = "",
  open,
}: {
  order: AdminOrder;
  link: boolean;
  search?: string;
  open?: (id: string, element: HTMLElement) => void;
}) {
  return link ? (
    <Link className="studio-order-reference" href={orderDetailHref(order.id)}>
      {order.reference}
      <span aria-hidden="true"> ↗</span>
    </Link>
  ) : (
    <a
      className="studio-order-reference"
      href={orderDetailHref(order.id, search)}
      onClick={(event) => {
        if (
          !open ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        event.preventDefault();
        open(order.id, event.currentTarget);
      }}
    >
      {order.reference}
      <span aria-hidden="true"> ↗</span>
    </a>
  );
}
export function OrdersView({
  orders,
  recent = false,
  search = "",
  open,
}: {
  orders: AdminOrder[];
  recent?: boolean;
  search?: string;
  open?: (id: string, element: HTMLElement) => void;
}) {
  return (
    <div className="studio-orders-view">
      <div className="studio-orders-table">
        <table>
          <caption className="studio-visually-hidden">
            {recent
              ? "Solicitudes demostrativas recientes"
              : "Resultados de solicitudes demostrativas"}
          </caption>
          <thead>
            <tr>
              <th scope="col">Referencia</th>
              <th scope="col">Cliente de prueba</th>
              <th scope="col">Fecha</th>
              <th scope="col" className="studio-amount">
                Subtotal DEMO
              </th>
              <th scope="col">Estado</th>
              <th scope="col">Pago DEMO</th>
              {!recent && <th scope="col">Detalle</th>}
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <th scope="row">
                  <Reference
                    order={order}
                    link={recent}
                    search={search}
                    open={open}
                  />
                </th>
                <td className="studio-customer">{order.contact.name}</td>
                <td>
                  <time dateTime={order.created_at ?? undefined}>
                    {formatOrderDate(order.created_at)}
                  </time>
                </td>
                <td className="studio-amount">
                  {formatDemoAmount(order.subtotal)}
                </td>
                <td>
                  <OrderBadge status={order.status} />
                </td>
                <td>
                  <PaymentBadge status={order.payment_status} />
                </td>
                {!recent && (
                  <td>
                    <a
                      className="atelier-open-link"
                      aria-label={`Abrir pedido ${order.reference}`}
                      href={orderDetailHref(order.id, search)}
                      onClick={(event) => {
                        if (
                          !open ||
                          event.button !== 0 ||
                          event.metaKey ||
                          event.ctrlKey ||
                          event.shiftKey ||
                          event.altKey
                        )
                          return;
                        event.preventDefault();
                        open(order.id, event.currentTarget);
                      }}
                    >
                      Abrir
                      <span className="studio-visually-hidden">
                        {" "}
                        pedido {order.reference}
                      </span>{" "}
                      ↗
                    </a>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul
        className="studio-order-cards"
        aria-label={
          recent ? "Solicitudes recientes" : "Resultados de solicitudes"
        }
      >
        {orders.map((order) => (
          <li key={order.id}>
            <article className="studio-order-card">
              <div className="studio-order-card-top">
                <Reference
                  order={order}
                  link={recent}
                  search={search}
                  open={open}
                />
                <OrderBadge status={order.status} />
              </div>
              <h3>{order.contact.name}</h3>
              <time dateTime={order.created_at ?? undefined}>
                {formatOrderDate(order.created_at)}
              </time>
              <div className="studio-order-card-bottom">
                <div>
                  <span>Subtotal DEMO</span>
                  <strong>{formatDemoAmount(order.subtotal)}</strong>
                </div>
                <div>
                  <span>Pago DEMO</span>
                  <PaymentBadge status={order.payment_status} />
                </div>
              </div>
              {!recent && (
                <a
                  className="atelier-open-link"
                  aria-label={`Abrir pedido ${order.reference}`}
                  href={orderDetailHref(order.id, search)}
                  onClick={(event) => {
                    if (
                      !open ||
                      event.button !== 0 ||
                      event.metaKey ||
                      event.ctrlKey ||
                      event.shiftKey ||
                      event.altKey
                    )
                      return;
                    event.preventDefault();
                    open(order.id, event.currentTarget);
                  }}
                >
                  Abrir pedido
                  <span className="studio-visually-hidden">
                    {" "}
                    {order.reference}
                  </span>{" "}
                  ↗
                </a>
              )}
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
