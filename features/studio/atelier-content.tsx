"use client";
import { useEffect, useRef, useState } from "react";
import type { AdminOrder } from "./contracts";
import {
  atelierPaymentLabels,
  commercialTransitions,
  formatAtelierDate,
  paymentTransitions,
  type OrderTransition,
} from "./atelier-domain";
import { formatDemoAmount, orderLabels } from "./order-domain";
import { DemoNote, OrderBadge } from "./operational-ui";
import { StudioButton, StudioNotice } from "./ui";
import { cancellationReasons } from '@/lib/order-cancellation';

export function CopyValue({ value, label }: { value: string; label: string }) {
  const [message, setMessage] = useState("");
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return (
    <span className="atelier-copy">
      <button
        type="button"
        aria-label={`Copiar ${label}`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            if (mounted.current) setMessage(`${label} copiada.`);
          } catch {
            if (mounted.current)
              setMessage(
                "No pudimos copiar. Puedes seleccionar el texto manualmente.",
              );
          }
        }}
      >
        Copiar <span aria-hidden="true">↗</span>
      </button>
      <span role="status">{message}</span>
    </span>
  );
}
export function AtelierContent({
  order,
  disabled,
  propose,
}: {
  order: AdminOrder;
  disabled: boolean;
  propose: (next: OrderTransition) => void;
}) {
  const path = [
    "new",
    "contacted",
    "confirmed",
    "shipped",
    "delivered",
  ] as const;
  const current = path.findIndex((status) => status === order.status);
  const allowedPaymentTransitions = paymentTransitions[order.payment_status].filter(status=>!(order.cancellation?.cancelled_at&&status==='verified'));
  return (
    <>
      <section className="atelier-order-header">
        <span className="studio-eyebrow">Orden de Compra</span>
        <h3>{order.reference}</h3>
        <CopyValue value={order.reference} label="referencia" />
        <time dateTime={order.created_at ?? undefined}>
          {formatAtelierDate(order.created_at)}
        </time>
        <div className="atelier-current-states">
          <OrderBadge status={order.status} />
          <span>Verificación de Pago · {atelierPaymentLabels[order.payment_status]}</span>
        </div>
        <div className="atelier-header-subtotal">
          <span>Subtotal registrado · USD</span>
          <strong>{formatDemoAmount(order.subtotal)}</strong>
        </div>
      </section>
      <DemoNote />
      {order.cancellation?.cancelled_at&&<section className="atelier-order-header"><h3>Cancelación solicitada por la clienta</h3><p>{order.cancellation.reason?cancellationReasons[order.cancellation.reason]:'Motivo no disponible'}</p>{order.cancellation.comment&&<p>{order.cancellation.comment}</p>}<time dateTime={order.cancellation.cancelled_at}>{formatAtelierDate(order.cancellation.cancelled_at)}</time><p>Conservamos los artículos y datos registrados. La verificación posterior de pago está bloqueada.</p></section>}
      <section
        className="atelier-progress"
        aria-labelledby="atelier-progress-title"
      >
        <div className="atelier-section-heading">
          <span aria-hidden="true">01</span>
          <h3 id="atelier-progress-title">El recorrido del pedido</h3>
        </div>
        {order.status === "cancelled" ? (
          <StudioNotice>
            Solicitud cancelada. Este estado es definitivo y no forma parte del
            recorrido de entrega.
          </StudioNotice>
        ) : (
          <ol>
            {path.map((status, index) => (
              <li
                key={status}
                className={index <= current ? "atelier-step-reached" : ""}
                aria-current={status === order.status ? "step" : undefined}
              >
                <span aria-hidden="true">
                  {index < current ? "✓" : index + 1}
                </span>
                {orderLabels[status]}
                {status === order.status && <small>Estado actual</small>}
              </li>
            ))}
          </ol>
        )}
        <div
          className="atelier-actions"
          aria-label="Transiciones comerciales disponibles"
        >
          {commercialTransitions[order.status].length ? (
            commercialTransitions[order.status].map((status) => (
              <StudioButton
                key={status}
                disabled={disabled}
                className={
                  status === "cancelled"
                    ? "studio-secondary-button atelier-cancel"
                    : ""
                }
                onClick={() => propose({ kind: "status", value: status })}
              >
                {status === "cancelled"
                  ? "Cancelar solicitud"
                  : `Marcar como ${orderLabels[status].toLowerCase()}`}
              </StudioButton>
            ))
          ) : (
            <p>
              El estado comercial es definitivo. No hay transiciones
              disponibles.
            </p>
          )}
        </div>
      </section>
      <section className="atelier-items" aria-labelledby="atelier-items-title">
        <div className="atelier-section-heading">
          <span aria-hidden="true">02</span>
          <h3 id="atelier-items-title">La selección</h3>
        </div>
        {order.items?.length ? (
          <ul>
            {order.items.map((item, index) => (
              <li key={item.id}>
                <div className="atelier-item-heading">
                  <span aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h4>{item.product_name}</h4>
                    <span className="atelier-product-id">
                      Producto: {item.product_id}
                    </span>
                  </div>
                  <strong>{formatDemoAmount(item.line_total)}</strong>
                </div>
                <dl>
                  <div>
                    <dt>Color</dt>
                    <dd>{item.color}</dd>
                  </div>
                  <div>
                    <dt>Talla</dt>
                    <dd>{item.shoe_size}</dd>
                  </div>
                  <div>
                    <dt>Cantidad</dt>
                    <dd>{item.quantity}</dd>
                  </div>
                  <div>
                    <dt>Precio unitario</dt>
                    <dd>{formatDemoAmount(item.unit_price)}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        ) : (
          <p>No hay artículos disponibles en esta solicitud.</p>
        )}
      </section>
      <div className="atelier-information">
        <section aria-labelledby="atelier-contact-title">
          <div className="atelier-section-heading">
            <span aria-hidden="true">03</span>
            <h3 id="atelier-contact-title">Contacto</h3>
          </div>
          <dl>
            <div>
              <dt>Nombre</dt>
              <dd>{order.contact.name}</dd>
            </div>
            <div>
              <dt>Correo electrónico</dt>
              <dd>{order.contact.email}</dd>
            </div>
          </dl>
          <CopyValue value={order.contact.email} label="dirección de correo" />
        </section>
        <section aria-labelledby="atelier-delivery-title">
          <div className="atelier-section-heading">
            <span aria-hidden="true">04</span>
            <h3 id="atelier-delivery-title">Entrega</h3>
          </div>
          <dl>
            <div>
              <dt>Departamento</dt>
              <dd>{order.delivery.department}</dd>
            </div>
            <div>
              <dt>Municipio</dt>
              <dd>{order.delivery.municipality}</dd>
            </div>
            <div>
              <dt>Dirección</dt>
              <dd className="atelier-preserve-text">
                {order.delivery.address}
              </dd>
            </div>
            <div>
              <dt>Indicaciones</dt>
              <dd className="atelier-preserve-text">
                {order.delivery.notes?.trim()
                  ? order.delivery.notes
                  : "Sin indicaciones adicionales"}
              </dd>
            </div>
          </dl>
        </section>
      </div>
      <section
        className="atelier-payment"
        aria-labelledby="atelier-payment-title"
      >
        <div className="atelier-section-heading">
          <span aria-hidden="true">05</span>
          <h3 id="atelier-payment-title">Verificación del pago</h3>
        </div>
        <p>
          Estado actual:{" "}
          <strong>{atelierPaymentLabels[order.payment_status]}</strong>
        </p>
        <p className="atelier-fine-print">
          Esta marca administrativa es independiente del estado comercial. No
          confirma una transferencia bancaria ni un cobro real.
        </p>
        <div className="atelier-actions">
          {allowedPaymentTransitions.length ? (
            allowedPaymentTransitions.map((status) => (
              <StudioButton
                disabled={disabled}
                key={status}
                onClick={() => propose({ kind: "payment", value: status })}
              >
                {status === "pending"
                  ? "Marcar pendiente de verificación"
                  : "Marcar como verificado"}
              </StudioButton>
            ))
          ) : (
            <span>{order.cancellation?.cancelled_at?'La solicitud fue cancelada por la clienta; no puede marcarse como verificada.':'La verificación del pago es definitiva y habilita el despacho.'}</span>
          )}
        </div>
      </section>
      <section className="atelier-summary" aria-label="Resumen comercial">
        <div>
          <span>Subtotal registrado · USD</span>
          <strong>{formatDemoAmount(order.subtotal)}</strong>
        </div>
        <div>
          <span>Costo de envío</span>
          <span>Pendiente de confirmar</span>
        </div>
        <p>
          Subtotal confirmado de los artículos registrados en esta orden.
        </p>
      </section>
    </>
  );
}
export function TransitionConfirmation({
  order,
  proposal,
  busy,
  confirm,
  cancel,
}: {
  order: AdminOrder;
  proposal: OrderTransition;
  busy: boolean;
  confirm: () => void;
  cancel: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  const from =
    proposal.kind === "status"
      ? orderLabels[order.status]
      : atelierPaymentLabels[order.payment_status];
  const to =
    proposal.kind === "status"
      ? orderLabels[proposal.value]
      : atelierPaymentLabels[proposal.value];
  return (
    <section
      className="atelier-confirmation"
      aria-labelledby="atelier-confirm-title"
    >
      <span className="studio-eyebrow">Un cambio con intención</span>
      <h3 ref={heading} tabIndex={-1} id="atelier-confirm-title">
        Confirma el
        <br />
        <em>próximo paso.</em>
      </h3>
      <p>
        {proposal.kind === "status"
          ? "Estado comercial"
          : "Verificación de Pago"}
      </p>
      <div className="atelier-confirm-transition">
        <span>{from}</span>
        <span aria-hidden="true">→</span>
        <strong>{to}</strong>
      </div>
      <p>
        Solicitud <strong>{order.reference}</strong>
      </p>
      <StudioNotice>
        {proposal.kind === "payment"
          ? "Confirma que el comprobante bancario o el acuerdo de pago ha sido revisado con el cliente. Esta acción no admite retrocesos."
          : proposal.value === "cancelled"
            ? "La cancelación es definitiva. No podrás reabrir esta solicitud desde el Studio."
            : proposal.value === "delivered"
              ? "La entrega cierra el recorrido comercial. No podrás volver a estados anteriores."
              : "Laravel comprobará si la transición sigue permitida. No se admiten retrocesos."}
      </StudioNotice>
      <div className="atelier-actions">
        <StudioButton disabled={busy} onClick={confirm}>
          {busy ? "Guardando cambio…" : "Confirmar cambio"}
        </StudioButton>
        <StudioButton
          className="studio-secondary-button"
          disabled={busy}
          onClick={cancel}
        >
          Volver al pedido
        </StudioButton>
      </div>
      <p role="status">
        {busy
          ? "Espera la confirmación del servidor antes de cerrar este pedido."
          : "El cambio se aplicará únicamente cuando Laravel lo confirme."}
      </p>
    </section>
  );
}
