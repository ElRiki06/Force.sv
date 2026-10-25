"use client";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { OrderAtelier } from "./order-atelier";
import { orderDetailHref } from "./atelier-domain";
import { useStudioAuth } from "./auth-provider";
import {
  DemoNote,
  OperationalEmpty,
  OperationalSkeleton,
  ResourceError,
  UpdatedAt,
} from "./operational-ui";
import {
  OrdersFilters,
  ReferenceSearch,
  type FilterChange,
} from "./orders-filters";
import { OrdersView } from "./orders-view";
import { parseOrdersQuery } from "./order-domain";
import { StudioBadge, StudioButton, StudioNotice, StudioReveal } from "./ui";
import { useStudioResource } from "./use-studio-resource";

export function StudioOrders() {
  const { api } = useStudioAuth();
  const [searchReset, setSearchReset] = useState(0);
  const [pendingOrder, setPendingOrder] = useState<string | null>(null);
  const search = useSearchParams().toString();
  const params = new URLSearchParams(search);
  const pedido = params.has("pedido")
    ? (params.get("pedido") ?? "").toLowerCase()
    : null;
  params.delete("pedido");
  const filterSearch = params.toString();
  const opener = useRef<HTMLElement | null>(null);
  const returnFocus = useCallback(() => {
    if (opener.current?.isConnected && opener.current.getClientRects().length)
      opener.current.focus();
    else document.querySelector<HTMLElement>("#contenido")?.focus();
  }, []);
  const openOrder = useCallback((id: string, element: HTMLElement) => {
    opener.current = element;
    window.history.pushState(
      null,
      "",
      orderDetailHref(id, window.location.search),
    );
  }, []);
  const closeOrder = useCallback(() => {
    const params = new URLSearchParams(window.location.search);
    params.delete("pedido");
    window.history.replaceState(
      null,
      "",
      `/admin/pedidos/${params.size ? `?${params}` : ""}`,
    );
  }, []);
  const { query, invalid } = useMemo(
    () => parseOrdersQuery(new URLSearchParams(filterSearch)),
    [filterSearch],
  );
  const key = JSON.stringify(query);
  const load = useCallback(
    (signal: AbortSignal) => api.orders(query, signal),
    [api, query],
  );
  const resource = useStudioResource(invalid ? null : key, load);
  const change: FilterChange = useCallback((changes, replace = false) => {
    // This route is fixed. Read the latest complete intent so rapid controls compose safely.
    if (window.location.pathname.replace(/\/$/, "") !== "/admin/pedidos")
      return;
    const params = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (
        !value ||
        (key === "page" && value === "1") ||
        (key === "sort" && value === "-created_at")
      )
        params.delete(key);
      else params.set(key, value);
    }
    const href = `/admin/pedidos/${params.size ? `?${params}` : ""}`;
    if (href === window.location.pathname + window.location.search) return;
    if (replace) window.history.replaceState(null, "", href);
    else window.history.pushState(null, "", href);
  }, []);
  const clear = useCallback(() => {
    setSearchReset((value) => value + 1);
    window.history.pushState(null, "", "/admin/pedidos/");
  }, []);
  useEffect(() => {
    const meta = resource.data?.meta;
    if (!resource.loading && meta && meta.page > meta.last_page) {
      change({ page: String(meta.last_page) }, true);
    }
  }, [resource.data, resource.loading, change]);
  const filtered = Boolean(
    query.reference || query.status || query.payment_status,
  );
  const page = resource.data;
  return (
    <StudioReveal className="studio-operational-page">
      <div className="studio-page-heading studio-operational-heading">
        <div>
          <span className="studio-eyebrow">Atención en cada detalle</span>
          <h1>
            Detrás de
            <br />
            <em>cada selección.</em>
          </h1>
          <p>
            El centro de pedidos. Consulta las solicitudes y encuentra cada
            próximo paso.
          </p>
        </div>
        <StudioBadge>Pedidos · DEMO</StudioBadge>
      </div>
      <div className="studio-module-heading">
        <div>
          <span className="studio-eyebrow">02 — Centro de pedidos</span>
          <UpdatedAt date={resource.updatedAt} />
        </div>
        <StudioButton
          className="studio-secondary-button"
          disabled={resource.loading || invalid}
          onClick={resource.refresh}
        >
          {resource.loading ? "Actualizando…" : "Actualizar"}
          <span aria-hidden="true">↻</span>
        </StudioButton>
      </div>
      <section
        className="studio-order-tools"
        aria-label="Buscar y organizar pedidos"
      >
        <ReferenceSearch
          key={`${query.reference ?? ""}:${searchReset}`}
          value={query.reference ?? ""}
          change={change}
        />
        <OrdersFilters query={query} change={change} clear={clear} />
      </section>
      <DemoNote />
      {invalid ? (
        <div className="studio-resource-error">
          <StudioNotice role="alert">
            La URL contiene filtros no válidos. Restablece las opciones para
            consultar las solicitudes.
          </StudioNotice>
          <StudioButton onClick={clear}>Restablecer filtros</StudioButton>
        </div>
      ) : (
        <>
          <div
            className="studio-results-heading"
            role="status"
            aria-live="polite"
          >
            <h2>
              {resource.loading
                ? "Consultando solicitudes…"
                : page
                  ? `${page.meta.total} ${page.meta.total === 1 ? "solicitud" : "solicitudes"}${filtered ? (page.meta.total === 1 ? " encontrada" : " encontradas") : page.meta.total === 1 ? " registrada" : " registradas"}`
                  : "Solicitudes"}
            </h2>
            <span>
              {query.reference
                ? `Búsqueda: ${query.reference}`
                : "Consulta de solicitudes DEMO"}
            </span>
          </div>
          <div aria-busy={resource.loading} className="studio-results-region">
            {resource.error ? (
              <ResourceError
                message={resource.error}
                retry={resource.refresh}
              />
            ) : !page ? (
              <OperationalSkeleton />
            ) : page.data.length ? (
              <OrdersView
                orders={page.data}
                search={filterSearch}
                open={openOrder}
              />
            ) : page.meta.total > 0 ? (
              <div className="studio-page-outside">
                <StudioNotice>
                  Esta página ya no contiene solicitudes. Regresa a la primera
                  página para continuar.
                </StudioNotice>
                <StudioButton onClick={() => change({ page: "1" })}>
                  Ir a la primera página
                </StudioButton>
              </div>
            ) : (
              <OperationalEmpty
                filtered={filtered}
                clear={filtered ? clear : undefined}
              />
            )}
          </div>
          {page && !resource.error && (
            <nav
              className="studio-pagination"
              aria-label="Paginación de pedidos"
            >
              <span>
                Página {page.meta.page} de {page.meta.last_page}{" "}
                <small>· {page.meta.total} resultados</small>
              </span>
              <div>
                <StudioButton
                  className="studio-secondary-button"
                  disabled={resource.loading || page.meta.page <= 1}
                  onClick={() => change({ page: String(page.meta.page - 1) })}
                >
                  ← Anterior
                </StudioButton>
                <StudioButton
                  className="studio-secondary-button"
                  disabled={
                    resource.loading ||
                    page.meta.page >= page.meta.last_page ||
                    page.meta.page >= 10000
                  }
                  onClick={() => change({ page: String(page.meta.page + 1) })}
                >
                  Siguiente →
                </StudioButton>
              </div>
            </nav>
          )}
        </>
      )}
      <AnimatePresence>
        {(pendingOrder ?? pedido) !== null && (
          <OrderAtelier
            id={(pendingOrder ?? pedido)!}
            close={closeOrder}
            returnFocus={returnFocus}
            pendingChanged={setPendingOrder}
          />
        )}
      </AnimatePresence>
    </StudioReveal>
  );
}
