"use client";
import { useEffect, useRef } from "react";
import { motion, useReducedMotion, useIsPresent } from "motion/react";
import { useDialogScrollBoundary } from "@/hooks/use-dialog-scroll-boundary";
import { validOrderId } from "./atelier-domain";
import { AtelierContent, TransitionConfirmation } from "./atelier-content";
import { useOrderAtelier } from "./use-order-atelier";
import { OperationalSkeleton } from "./operational-ui";
import { StudioButton, StudioNotice } from "./ui";

export function OrderAtelier({
  id,
  close,
  returnFocus,
  pendingChanged,
}: {
  id: string;
  close: () => void;
  returnFocus: () => void;
  pendingChanged: (id: string | null) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const present = useIsPresent();
  useDialogScrollBoundary(dialog, true);
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    title.current?.focus();
    return () => {
      element?.close();
      returnFocus();
    };
  }, [returnFocus]);
  useEffect(() => {
    if (dialog.current) dialog.current.inert = !present;
  }, [present]);
  return (
    <dialog
      ref={dialog}
      className="atelier-dialog"
      aria-labelledby="atelier-title"
      onCancel={(event) => {
        if (!validOrderId(id)) {
          event.preventDefault();
          close();
        }
      }}
    >
      {validOrderId(id) ? (
        <AtelierWorkspace
          key={id}
          id={id}
          close={close}
          dialog={dialog}
          pendingChanged={pendingChanged}
        />
      ) : (
        <div className="atelier-workspace">
          <header className="atelier-topbar">
            <h2 ref={title} tabIndex={-1} id="atelier-title">
              Order Atelier
            </h2>
            <button
              className="atelier-close"
              type="button"
              aria-label="Cerrar detalle"
              onClick={close}
            >
              ×
            </button>
          </header>
          <div className="atelier-body">
            <StudioNotice role="alert">
              El identificador del pedido no es válido. Regresa al listado para
              abrir una solicitud.
            </StudioNotice>
            <StudioButton onClick={close}>Volver al listado</StudioButton>
          </div>
        </div>
      )}
    </dialog>
  );
}
function AtelierWorkspace({
  id,
  close,
  dialog,
  pendingChanged,
}: {
  id: string;
  close: () => void;
  dialog: React.RefObject<HTMLDialogElement | null>;
  pendingChanged: (id: string | null) => void;
}) {
  const atelier = useOrderAtelier(id, pendingChanged);
  const { busy, proposal, cancel: cancelProposal } = atelier;
  const reduced = useReducedMotion();
  const title = useRef<HTMLHeadingElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const lastAction = useRef<HTMLElement | null>(null);
  useEffect(() => {
    title.current?.focus();
  }, []);
  useEffect(() => {
    if (!atelier.busy) return;
    const pinned = window.location.pathname + window.location.search;
    const back = () => {
      window.history.pushState(null, "", pinned);
    };
    const unload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("popstate", back);
    window.addEventListener("beforeunload", unload);
    return () => {
      window.removeEventListener("popstate", back);
      window.removeEventListener("beforeunload", unload);
    };
  }, [atelier.busy]);
  useEffect(() => {
    const element = dialog.current;
    const cancel = (event: Event) => {
      event.preventDefault();
      if (busy) return;
      if (proposal) cancelProposal();
      else close();
    };
    element?.addEventListener("cancel", cancel);
    return () => element?.removeEventListener("cancel", cancel);
  }, [busy, proposal, cancelProposal, close, dialog]);
  useEffect(() => {
    if (!atelier.proposal && lastAction.current) {
      const action = lastAction.current;
      lastAction.current = null;
      if (action.isConnected && !action.matches(":disabled")) action.focus();
      else title.current?.focus();
    }
  }, [atelier.proposal]);
  return (
    <motion.div
      className="atelier-workspace"
      initial={{ x: reduced ? 0 : 45, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: reduced ? 0 : 45, opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.28 }}
    >
      <header className="atelier-topbar">
        <div>
          <span className="studio-eyebrow">FORCÉ Studio · Espacio privado</span>
          <h2 ref={title} tabIndex={-1} id="atelier-title">
            Order <em>Atelier</em>
          </h2>
        </div>
        <button
          className="atelier-close"
          type="button"
          aria-label="Cerrar detalle"
          disabled={atelier.busy}
          onClick={close}
        >
          ×
        </button>
      </header>
      <div
        ref={content}
        className="atelier-body"
        aria-busy={atelier.loading || atelier.busy}
      >
        {atelier.notice && <StudioNotice>{atelier.notice}</StudioNotice>}
        {atelier.error && (
          <div className="atelier-error">
            <StudioNotice role="alert">{atelier.error}</StudioNotice>
            {!atelier.missing && (
              <StudioButton
                className="studio-secondary-button"
                disabled={atelier.busy}
                onClick={() => void atelier.retry()}
              >
                Consultar pedido de nuevo
              </StudioButton>
            )}
          </div>
        )}
        {atelier.loading ? (
          <OperationalSkeleton />
        ) : atelier.order ? (
          atelier.proposal ? (
            <TransitionConfirmation
              order={atelier.order}
              proposal={atelier.proposal}
              busy={atelier.busy}
              confirm={() => void atelier.confirm()}
              cancel={atelier.cancel}
            />
          ) : (
            <>
              <div className="atelier-refresh">
                <StudioButton
                  className="studio-secondary-button"
                  onClick={() => void atelier.retry()}
                >
                  Actualizar pedido ↻
                </StudioButton>
              </div>
              <AtelierContent
                order={atelier.order}
                disabled={atelier.busy}
                propose={(next) => {
                  lastAction.current = document.activeElement as HTMLElement;
                  atelier.propose(next);
                  content.current?.scrollTo({ top: 0, behavior: "instant" });
                }}
              />
            </>
          )
        ) : (
          !atelier.loading && (
            <StudioButton onClick={close}>Volver al listado</StudioButton>
          )
        )}
      </div>
    </motion.div>
  );
}
