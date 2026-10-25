"use client";
import { motion, useReducedMotion } from "motion/react";
import { useSyncExternalStore } from "react";
import type { OrderStatus, PaymentStatus } from "./contracts";
import { orderLabels, paymentLabels } from "./order-domain";
import { SoulLine, StudioBadge, StudioButton, StudioNotice } from "./ui";

export function OrderBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`studio-status status-${status}`}>
      <span aria-hidden="true" />
      {orderLabels[status]}
    </span>
  );
}
export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={`studio-payment payment-${status}`}>
      {paymentLabels[status]}
    </span>
  );
}
export function ResourceError({
  message,
  retry,
}: {
  message: string;
  retry: () => void;
}) {
  return (
    <div className="studio-resource-error">
      <StudioNotice role="alert">{message}</StudioNotice>
      <StudioButton onClick={retry}>Volver a intentar</StudioButton>
    </div>
  );
}
export function OperationalEmpty({
  filtered = false,
  clear,
}: {
  filtered?: boolean;
  clear?: () => void;
}) {
  return (
    <section className="studio-operational-empty">
      <SoulLine />
      <span className="studio-eyebrow">
        {filtered ? "Una nueva mirada" : "El inicio de un recorrido"}
      </span>
      <h2>
        {filtered ? (
          <>
            Busquemos desde
            <br />
            <em>otro lugar.</em>
          </>
        ) : (
          <>
            Todo empieza
            <br />
            <em>con un primer paso.</em>
          </>
        )}
      </h2>
      <p>
        {filtered
          ? "No hay solicitudes que coincidan con esta búsqueda. Prueba otra referencia o ajusta los filtros."
          : "Todavía no existen solicitudes demostrativas registradas. Cuando lleguen, podrás acompañar su recorrido desde aquí."}
      </p>
      {clear && (
        <StudioButton onClick={clear}>Limpiar búsqueda y filtros</StudioButton>
      )}
    </section>
  );
}
export function OperationalSkeleton({ cards = false }: { cards?: boolean }) {
  return (
    <div
      className={cards ? "studio-stat-skeletons" : "studio-row-skeletons"}
      role="status"
      aria-label="Consultando solicitudes…"
    >
      {[0, 1, 2, 3].map((index) => (
        <div key={index} aria-hidden="true">
          <span className="studio-skeleton" />
        </div>
      ))}
    </div>
  );
}
export function Metric({
  label,
  value,
  note,
  featured = false,
}: {
  label: string;
  value: number;
  note: string;
  featured?: boolean;
}) {
  const reduced = useReducedMotion();
  return (
    <article
      className={`studio-metric ${featured ? "studio-metric-featured" : ""}`}
    >
      <span>{label}</span>
      <motion.strong
        key={value}
        initial={{ opacity: 0.45, y: reduced ? 0 : 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 0.22 }}
      >
        {new Intl.NumberFormat("es-SV").format(value)}
      </motion.strong>
      <small>{note}</small>
    </article>
  );
}
const subscribe = () => () => {};
export function StudioToday() {
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  if (!mounted) return <span className="studio-today">FORCÉ Studio</span>;
  const now = new Date();
  const hour = Number(
    new Intl.DateTimeFormat("es-SV", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: "America/El_Salvador",
    }).format(now),
  );
  return (
    <div className="studio-today">
      <span>
        {hour < 12
          ? "Buenos días"
          : hour < 19
            ? "Buenas tardes"
            : "Buenas noches"}{" "}
        · FORCÉ Studio
      </span>
      <time dateTime={now.toISOString()}>
        {new Intl.DateTimeFormat("es-SV", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "America/El_Salvador",
        }).format(now)}
      </time>
    </div>
  );
}
export function DemoNote() {
  return (
    <p className="studio-demo-note">
      <StudioBadge>DEMO</StudioBadge> Solicitudes demostrativas. Los subtotales
      no representan ventas, ingresos ni pagos reales.
    </p>
  );
}
export function UpdatedAt({ date }: { date: Date | null }) {
  return date ? (
    <span className="studio-updated">
      Actualizado a las{" "}
      {new Intl.DateTimeFormat("es-SV", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "America/El_Salvador",
      }).format(date)}
    </span>
  ) : null;
}
