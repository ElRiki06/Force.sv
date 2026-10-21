"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { NavIcon } from "./nav-icon";
import { panelSpring } from "@/components/motion/navigation-motion";
import { useDialogScrollBoundary } from "@/hooks/use-dialog-scroll-boundary";

interface AnimatedPanelProps {
  id: string;
  open: boolean;
  onClose: () => void;
  title: string;
  placement: "menu" | "search" | "cart";
  children: ReactNode;
}

export function AnimatedPanel({
  id,
  open,
  onClose,
  title,
  placement,
  children,
}: AnimatedPanelProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const reduced = useReducedMotion();
  const openRef = useRef(open);
  useDialogScrollBoundary(dialog, open);
  useEffect(() => {
    openRef.current = open;
    const surface =
      dialog.current?.querySelector<HTMLElement>(".panel-surface");
    if (surface) surface.inert = !open;
    if (open && !dialog.current?.open) dialog.current?.showModal();
  }, [open]);
  const offset = reduced
    ? {}
    : placement === "cart"
      ? { x: "100%" }
      : { y: -16, scale: 0.98 };

  return (
    <dialog
      ref={dialog}
      id={id}
      aria-labelledby={titleId}
      className={`force-dialog dialog-${placement}`}
      onKeyDown={(event) => {
        if (event.key !== "Tab" || !open) return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>(
          'a[href], button:not(:disabled), input:not(:disabled), [tabindex="0"]',
        );
        const first = controls[0];
        const last = controls[controls.length - 1];
        const active = document.activeElement;
        if (event.shiftKey && (active === first || active?.id === titleId)) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && active === last) {
          event.preventDefault();
          first?.focus();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <AnimatePresence
        onExitComplete={() => {
          if (!openRef.current) dialog.current?.close();
        }}
      >
        {open ? (
          <motion.div
            key="overlay"
            className="panel-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.2 }}
          >
            <div className="panel-scrim" aria-hidden="true" onClick={onClose} />
            <motion.section
              className="panel-surface"
              initial={{ opacity: 0, ...offset }}
              animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              exit={{ opacity: 0, ...offset }}
              transition={reduced ? { duration: 0 } : panelSpring}
            >
              <div className="panel-heading">
                <h2 id={titleId} tabIndex={-1} autoFocus>
                  {title}
                </h2>
                <button
                  type="button"
                  className="icon-button panel-close"
                  aria-label={`Cerrar ${placement === "menu" ? "menú" : placement === "search" ? "búsqueda" : "carrito"}`}
                  onClick={onClose}
                >
                  <NavIcon name="close" />
                </button>
              </div>
              {children}
            </motion.section>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </dialog>
  );
}
