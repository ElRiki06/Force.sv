"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { StudioApiError } from "./api";
import { useStudioAuth } from "./auth-provider";
import { useStudioData } from "./data-context";
import {
  commercialTransitions,
  paymentTransitions,
  validOrderId,
  type OrderTransition,
} from "./atelier-domain";
import type { AdminOrder } from "./contracts";

export function useOrderAtelier(id: string, pendingChanged: (id: string | null) => void) {
  const { api } = useStudioAuth();
  const { invalidate } = useStudioData();
  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [proposal, setProposal] = useState<OrderTransition | null>(null);
  const lock = useRef(false);
  const current = useRef<AdminOrder | null>(null);
  const read = useRef<AbortController | null>(null);
  const write = useRef<AbortController | null>(null);
  const alive = useRef(true);
  const fetchOrder = useCallback(async () => {
    read.current?.abort();
    const controller = new AbortController();
    read.current = controller;
    setLoading(true);
    setError(null);
    setMissing(false);
    try {
      const { data } = await api.order(id, controller.signal);
      if (!alive.current || controller.signal.aborted) return;
      if (data.id !== id || !Array.isArray(data.items) || data.is_demo !== true)
        throw new StudioApiError(502, "invalid_order");
      current.current = data;
      setOrder(data);
    } catch (failure) {
      if (!alive.current || controller.signal.aborted) return;
      setMissing(failure instanceof StudioApiError && failure.status === 404);
      setError(
        failure instanceof StudioApiError && failure.status === 404
          ? "No encontramos esta solicitud. Puede que ya no esté disponible."
          : "No pudimos consultar el pedido. Revisa la conexión e inténtalo de nuevo.",
      );
      current.current = null;
      setOrder(null);
    } finally {
      if (alive.current && !controller.signal.aborted) setLoading(false);
    }
  }, [api, id]);
  useEffect(() => {
    alive.current = true;
    if (validOrderId(id))
      void Promise.resolve().then(() => {
        if (alive.current) void fetchOrder();
      });
    return () => {
      alive.current = false;
      read.current?.abort();
      write.current?.abort();
    };
  }, [id, fetchOrder]);
  const propose = (next: OrderTransition) => {
    const value = current.current;
    if (lock.current || !value) return;
    const allowed =
      next.kind === "status"
        ? commercialTransitions[value.status].includes(next.value)
        : paymentTransitions[value.payment_status].includes(next.value);
    if (allowed) {
      setError(null);
      setNotice(null);
      setProposal(next);
    }
  };
  const confirm = async () => {
    const value = current.current;
    if (lock.current || !proposal || !value) return;
    const next = proposal;
    if (
      next.kind === "status"
        ? !commercialTransitions[value.status].includes(next.value)
        : !paymentTransitions[value.payment_status].includes(next.value)
    ) {
      setProposal(null);
      return;
    }
    lock.current = true;
    pendingChanged(id);
    setBusy(true);
    setError(null);
    setNotice(null);
    const controller = new AbortController();
    write.current = controller;
    try {
      const result =
        next.kind === "status"
          ? await api.status(id, next.value, controller.signal)
          : await api.paymentStatus(id, next.value, controller.signal);
      if (!alive.current || controller.signal.aborted) return;
      if (result.data.id !== id || !Array.isArray(result.data.items))
        throw new StudioApiError(502, "invalid_order");
      current.current = result.data;
      setOrder(result.data);
      setProposal(null);
      setNotice(
        next.kind === "status"
          ? "Estado comercial actualizado con la confirmación de Laravel."
          : "Verificación DEMO actualizada. No representa un cobro real.",
      );
      invalidate();
    } catch (failure) {
      if (!alive.current || controller.signal.aborted) return;
      setProposal(null);
      if (failure instanceof StudioApiError && failure.status === 409) {
        current.current = null;
        setOrder(null);
        setNotice(
          "El pedido cambió o la transición ya no está permitida. Hemos solicitado su versión actual para que puedas revisarla.",
        );
        invalidate();
        await fetchOrder();
      } else {
        setError(
          failure instanceof StudioApiError && failure.status === 422
            ? "Laravel rechazó la transición. Revisa el estado actual antes de volver a intentar."
            : "No recibimos confirmación del cambio. El estado mostrado se conserva; consulta el pedido antes de volver a intentar, pues el servidor podría haber recibido la operación.",
        );
      }
    } finally {
      if (alive.current && !controller.signal.aborted) {
        lock.current = false;
        setBusy(false);
        pendingChanged(null);
      }
    }
  };
  const cancel = useCallback(() => {
    if (!lock.current) setProposal(null);
  }, []);
  return {
    order,
    loading,
    busy,
    error,
    missing,
    notice,
    proposal,
    propose,
    confirm,
    retry: fetchOrder,
    cancel,
  };
}
