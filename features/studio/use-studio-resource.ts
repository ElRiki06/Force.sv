"use client";
import { useEffect, useState } from "react";
import { StudioApiError } from "./api";
import { useStudioData } from "./data-context";

interface Resource<T> {
  key: string;
  requestKey: string;
  data: T | null;
  error: string | null;
  updatedAt: Date | null;
  sessionRevision: number;
}
export function useStudioResource<T>(
  key: string | null,
  load: (signal: AbortSignal) => Promise<T>,
) {
  const [revision, setRevision] = useState(0);
  const { revision: sessionRevision } = useStudioData();
  const [result, setResult] = useState<Resource<T> | null>(null);
  const requestKey = `${key}:${revision}:${sessionRevision}`;
  useEffect(() => {
    if (key === null) return;
    const controller = new AbortController();
    // Deferring to a microtask avoids duplicate network starts during Strict Mode replay.
    void Promise.resolve().then(async () => {
      if (controller.signal.aborted) return;
      try {
        const data = await load(controller.signal);
        if (!controller.signal.aborted)
          setResult({
            key,
            requestKey,
            data,
            error: null,
            updatedAt: new Date(),
            sessionRevision,
          });
      } catch (error) {
        if (controller.signal.aborted) return;
        const message =
          error instanceof StudioApiError && error.status === 429
            ? "Hay demasiadas consultas en este momento. Espera un poco y vuelve a intentar."
            : error instanceof StudioApiError && error.status === 0
              ? "No pudimos conectar con Laravel. Revisa tu conexión y vuelve a intentar."
              : error instanceof StudioApiError && error.status === 422
                ? "No pudimos aplicar estos filtros. Revisa la referencia y las opciones seleccionadas."
                : "El servicio no pudo completar la consulta. Inténtalo de nuevo en un momento.";
        setResult({
          key,
          requestKey,
          data: null,
          error: message,
          updatedAt: null,
          sessionRevision,
        });
      }
    });
    return () => controller.abort();
  }, [key, requestKey, load, sessionRevision]);
  const matches =
    key !== null &&
    result?.key === key &&
    result.sessionRevision === sessionRevision;
  return {
    data: matches ? result.data : null,
    error: matches && result.requestKey === requestKey ? result.error : null,
    loading: key !== null && result?.requestKey !== requestKey,
    updatedAt: matches ? result.updatedAt : null,
    refresh: () => setRevision((value) => value + 1),
  };
}
