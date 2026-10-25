"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useDialogScrollBoundary } from "@/hooks/use-dialog-scroll-boundary";
import type { OrdersQuery, OrderStatus, PaymentStatus } from "./contracts";
import {
  orderLabels,
  orderStates,
  paymentLabels,
  paymentStates,
  sortLabels,
  validReference,
} from "./order-domain";
import { StudioButton, StudioField } from "./ui";

export type FilterChange = (
  changes: Partial<
    Record<"reference" | "status" | "payment_status" | "sort" | "page", string>
  >,
  replace?: boolean,
) => void;
export function ReferenceSearch({
  value,
  change,
}: {
  value: string;
  change: FilterChange;
}) {
  const [draft, setDraft] = useState(value);
  const normalized = draft.trim().toUpperCase();
  const invalid = !validReference(normalized);
  useEffect(() => {
    if (invalid || normalized === value) return;
    const timer = setTimeout(
      () => change({ reference: normalized, page: "1" }, true),
      350,
    );
    return () => clearTimeout(timer);
  }, [normalized, invalid, value, change]);
  return (
    <div className="studio-reference-search">
      <StudioField
        id="studio-reference"
        label="Buscar por referencia"
        type="search"
        autoComplete="off"
        spellCheck={false}
        maxLength={40}
        placeholder="DEMO-…"
        value={draft}
        onChange={(event) => setDraft(event.target.value.toUpperCase())}
        error={
          invalid
            ? "Utiliza DEMO- seguido de letras, números o guiones (máximo 40 caracteres)."
            : undefined
        }
      />
      <div className="studio-search-hint">
        {draft ? (
          <button
            type="button"
            onClick={() => {
              setDraft("");
              change({ reference: "", page: "1" }, true);
            }}
          >
            Limpiar búsqueda
          </button>
        ) : (
          <span>Busca por el inicio de una referencia.</span>
        )}
        {!invalid && normalized !== value && (
          <span role="status">Preparando búsqueda…</span>
        )}
      </div>
    </div>
  );
}
function FilterFields({
  query,
  change,
  prefix,
}: {
  query: OrdersQuery;
  change: FilterChange;
  prefix: string;
}) {
  return (
    <div className="studio-filter-fields">
      <div className="studio-field">
        <label htmlFor={`${prefix}-status`}>Estado comercial</label>
        <select
          id={`${prefix}-status`}
          value={query.status ?? ""}
          onChange={(event) =>
            change({ status: event.target.value, page: "1" })
          }
        >
          <option value="">Todos los estados</option>
          {orderStates.map((status) => (
            <option key={status} value={status}>
              {orderLabels[status]}
            </option>
          ))}
        </select>
      </div>
      <div className="studio-field">
        <label htmlFor={`${prefix}-payment`}>Estado de pago DEMO</label>
        <select
          id={`${prefix}-payment`}
          value={query.payment_status ?? ""}
          onChange={(event) =>
            change({ payment_status: event.target.value, page: "1" })
          }
        >
          <option value="">Todos los pagos</option>
          {paymentStates.map((status) => (
            <option key={status} value={status}>
              {paymentLabels[status]}
            </option>
          ))}
        </select>
      </div>
      <div className="studio-field">
        <label htmlFor={`${prefix}-sort`}>Ordenar solicitudes</label>
        <select
          id={`${prefix}-sort`}
          value={query.sort ?? "-created_at"}
          onChange={(event) => change({ sort: event.target.value, page: "1" })}
        >
          {Object.entries(sortLabels).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
export function OrdersFilters({
  query,
  change,
  clear,
}: {
  query: OrdersQuery;
  change: FilterChange;
  clear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();
  useDialogScrollBoundary(dialog, visible);
  useEffect(() => {
    const sheet = dialog.current?.querySelector<HTMLElement>(".studio-sheet");
    if (sheet) sheet.inert = !open;
    if (open)
      dialog.current
        ?.querySelector<HTMLButtonElement>("header button")
        ?.focus();
  }, [open]);
  const close = () => setOpen(false);
  const finish = () => {
    dialog.current?.close();
    setVisible(false);
    trigger.current?.focus();
  };
  useEffect(() => {
    if (!visible) return;
    const media = matchMedia("(min-width: 1100px)");
    const resize = () => {
      if (media.matches) {
        setOpen(false);
      }
    };
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, [visible]);
  const filters = [
    query.status
      ? {
          key: "status" as const,
          label: orderLabels[query.status as OrderStatus],
        }
      : null,
    query.payment_status
      ? {
          key: "payment_status" as const,
          label: `Pago: ${paymentLabels[query.payment_status as PaymentStatus]}`,
        }
      : null,
    query.reference
      ? { key: "reference" as const, label: query.reference }
      : null,
  ].filter((value) => value !== null);
  return (
    <>
      <div className="studio-desktop-filters">
        <FilterFields prefix="desktop" query={query} change={change} />
      </div>
      <button
        ref={trigger}
        className="studio-filter-trigger"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="studio-filter-dialog"
        onClick={() => {
          setVisible(true);
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        Filtros y orden <span>{filters.length || "＋"}</span>
      </button>
      {filters.length > 0 && (
        <div className="studio-active-filters" aria-label="Filtros activos">
          {filters.map((filter) => (
            <button
              type="button"
              key={filter.key}
              aria-label={`Quitar filtro ${filter.label}`}
              onClick={() => change({ [filter.key]: "", page: "1" })}
            >
              {filter.label}
              <span aria-hidden="true">×</span>
            </button>
          ))}
          <button
            className="studio-clear-filters"
            type="button"
            onClick={clear}
          >
            Limpiar todo
          </button>
        </div>
      )}
      <dialog
        ref={dialog}
        id="studio-filter-dialog"
        className="studio-filter-dialog"
        aria-labelledby="studio-filter-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
      >
        <AnimatePresence onExitComplete={finish}>
          {open && (
            <motion.div
              className="studio-sheet"
              initial={{ y: reduced ? 0 : "100%", opacity: reduced ? 0 : 1 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: reduced ? 0 : "100%", opacity: reduced ? 0 : 1 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 330, damping: 36 }
              }
            >
              <header>
                <div>
                  <span className="studio-eyebrow">Encuentra cada paso</span>
                  <h2 id="studio-filter-title">
                    Una mirada <em>precisa.</em>
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Cerrar filtros"
                  onClick={close}
                >
                  ×
                </button>
              </header>
              <FilterFields prefix="mobile" query={query} change={change} />
              <footer>
                <button type="button" onClick={clear}>
                  Limpiar filtros
                </button>
                <StudioButton onClick={close}>Ver resultados</StudioButton>
              </footer>
            </motion.div>
          )}
        </AnimatePresence>
      </dialog>
    </>
  );
}
