"use client";
import Link from "next/link";
import { useCallback } from "react";
import { useStudioAuth } from "./auth-provider";
import {
  formatDemoAmount,
  orderLabels,
  ordersHref,
  orderStates,
  paymentLabels,
  paymentStates,
} from "./order-domain";
import {
  DemoNote,
  Metric,
  OperationalEmpty,
  OperationalSkeleton,
  OrderBadge,
  ResourceError,
  StudioToday,
  UpdatedAt,
} from "./operational-ui";
import { OrdersView } from "./orders-view";
import { StudioBadge, StudioButton, StudioReveal } from "./ui";
import { useStudioResource } from "./use-studio-resource";

export function StudioDashboard() {
  const { api } = useStudioAuth();
  const load = useCallback(
    (signal: AbortSignal) =>
      api.dashboard(signal).then((result) => result.data),
    [api],
  );
  const loadRecent = useCallback(
    (signal: AbortSignal) =>
      api.orders({ per_page: 5, page: 1, sort: "-created_at" }, signal),
    [api],
  );
  const stats = useStudioResource("dashboard", load);
  const recent = useStudioResource("recent-orders", loadRecent);
  const counts = stats.data?.by_status ?? {};
  const count = (state: keyof typeof orderLabels) =>
    (counts as Partial<Record<keyof typeof orderLabels, number>>)[state] ?? 0;
  const busy = stats.loading || recent.loading;
  return (
    <StudioReveal className="studio-operational-page">
      <StudioToday />
      <div className="studio-page-heading studio-operational-heading">
        <div>
          <span className="studio-eyebrow">Tu mirada sobre FORCÉ</span>
          <h1>
            Cada paso,
            <br />
            <em>en perspectiva.</em>
          </h1>
          <p>
            Una mirada clara a las solicitudes y los detalles que merecen tu
            atención.
          </p>
        </div>
        <StudioBadge>Vista general · DEMO</StudioBadge>
      </div>
      <div className="studio-module-heading">
        <div>
          <span className="studio-eyebrow">01 — El pulso de la marca</span>
          <UpdatedAt date={stats.updatedAt} />
        </div>
        <StudioButton
          className="studio-secondary-button"
          disabled={busy}
          onClick={() => {
            stats.refresh();
            recent.refresh();
          }}
        >
          {busy ? "Actualizando…" : "Actualizar"}
          <span aria-hidden="true">↻</span>
        </StudioButton>
      </div>
      <div aria-busy={stats.loading} className="studio-stats-region">
        {stats.error ? (
          <ResourceError message={stats.error} retry={stats.refresh} />
        ) : !stats.data ? (
          <OperationalSkeleton cards />
        ) : (
          <>
            <div className="studio-metrics">
              <Metric
                featured
                label="Solicitudes registradas"
                value={stats.data.requests}
                note="Total de solicitudes DEMO"
              />
              <div className="studio-metric-group">
                <Metric
                  label="Pedidos nuevos"
                  value={count("new")}
                  note="Por iniciar su recorrido"
                />
                <Metric
                  label="Pendientes de gestión"
                  value={count("new") + count("contacted")}
                  note="Nuevos + contactados"
                />
                <Metric
                  label="Confirmados"
                  value={count("confirmed")}
                  note="Estado comercial confirmado"
                />
                <Metric
                  label="Entregados"
                  value={count("delivered")}
                  note="Recorrido completado"
                />
              </div>
            </div>
            <DemoNote />
            {stats.data.requests === 0 ? (
              <OperationalEmpty />
            ) : (
              <div className="studio-distribution-layout">
                <section
                  className="studio-distribution"
                  aria-labelledby="distribution-title"
                >
                  <div className="studio-section-rule">
                    <h2 id="distribution-title">
                      El recorrido de las solicitudes
                    </h2>
                    <span>Por estado comercial</span>
                  </div>
                  <ul>
                    {orderStates.map((status) => (
                      <li key={status}>
                        <div>
                          <OrderBadge status={status} />
                          <span>
                            {count(status)}{" "}
                            <span className="studio-visually-hidden">
                              solicitudes
                            </span>
                          </span>
                        </div>
                        <div
                          className="studio-distribution-track"
                          aria-hidden="true"
                        >
                          <span
                            className={`distribution-${status}`}
                            style={{
                              width: `${Math.min(100, (count(status) / stats.data!.requests) * 100)}%`,
                            }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
                <aside
                  className="studio-demonstrative-summary"
                  aria-label="Resumen demostrativo"
                >
                  <span className="studio-eyebrow">
                    Una lectura responsable
                  </span>
                  <h2>
                    Detrás de
                    <br />
                    <em>cada cifra.</em>
                  </h2>
                  <span className="studio-subtotal-label">
                    Subtotal de solicitudes DEMO
                  </span>
                  <strong>
                    {formatDemoAmount(stats.data.requested_subtotal)}
                  </strong>
                  <p>
                    Importe solicitado de referencia. No representa ingresos ni
                    pagos recibidos.
                  </p>
                  <dl>
                    {paymentStates.map((status) => (
                      <div key={status}>
                        <dt>{paymentLabels[status]}</dt>
                        <dd>
                          {(
                            stats.data!.by_payment_status as Partial<
                              Record<typeof status, number>
                            >
                          )[status] ?? 0}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </aside>
              </div>
            )}
          </>
        )}
      </div>
      <section className="studio-recent" aria-labelledby="recent-title">
        <div className="studio-module-heading">
          <div>
            <span className="studio-eyebrow">02 — Los últimos pasos</span>
            <h2 id="recent-title">
              Solicitudes <em>recientes.</em>
            </h2>
          </div>
          <Link
            className="studio-text-link"
            href={ordersHref({ sort: "-created_at" })}
          >
            Ver todos los pedidos <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div aria-busy={recent.loading}>
          {recent.error ? (
            <ResourceError message={recent.error} retry={recent.refresh} />
          ) : !recent.data ? (
            <OperationalSkeleton />
          ) : recent.data.data.length ? (
            <OrdersView recent orders={recent.data.data} />
          ) : (
            <p className="studio-recent-empty">
              Todavía no hay solicitudes recientes registradas.
            </p>
          )}
        </div>
      </section>
    </StudioReveal>
  );
}
