"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { apiRequest, fetchAdminIdentity, StudioApiError } from "./api";
import type { StudioApi } from "./api";
import type {
  AdminIdentity,
  AdminOrder,
  DashboardData,
  Envelope,
  OrdersPage,
  OrdersQuery,
  OrderStatus,
  PaymentStatus,
} from "./contracts";
import { studioSupabase } from "./supabase";
import { studioConfig } from "./config";
import { currentSession, trackRequest, useSession } from "@/lib/auth/session";

type AuthState =
  | {
      status:
        | "restoring"
        | "checking"
        | "anonymous"
        | "expired"
        | "denied"
        | "unconfigured"
        | "unavailable";
    }
  | { status: "authorized"; identity: AdminIdentity; email: string };
interface AuthContextValue {
  state: AuthState;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  retry: () => void;
  api: StudioApi;
}
const AuthContext = createContext<AuthContextValue | null>(null);

export function StudioAuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const sharedSession = useSession();
  const [state, setState] = useState<AuthState>(() => ({
    status: studioConfig() ? "restoring" : "unconfigured",
  }));
  const stateRef = useRef<AuthState>(state);
  const active = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const tokenRef = useRef<string | null>(null);
  const signedOut = useRef(false);
  const pendingRequests = useRef(new Set<AbortController>());
  const commit = useCallback((next: AuthState) => {
    stateRef.current = next;
    setState(next);
  }, []);
  const invalidate = useCallback(() => {
    generation.current++;
    active.current?.abort();
    for (const controller of pendingRequests.current) controller.abort();
    pendingRequests.current.clear();
    tokenRef.current = null;
  }, []);

  const verify = useCallback(
    async (session: Session | null) => {
      if (signedOut.current && session) return;
      if (
        session?.access_token === tokenRef.current &&
        stateRef.current.status === "authorized"
      )
        return;
      invalidate();
      const version = generation.current;
      if (!session) {
        commit({
          status:
            stateRef.current.status === "expired" ? "expired" : "anonymous",
        });
        return;
      }
      const controller = new AbortController();
      active.current = controller;
      commit({ status: "checking" });
      try {
        const result = await fetchAdminIdentity(
          session.access_token,
          controller.signal,
        );
        if (version !== generation.current || controller.signal.aborted) return;
        if (
          result.data.is_admin !== true ||
          result.data.user_id !== session.user.id
        )
          throw new StudioApiError(403, "forbidden");
        tokenRef.current = session.access_token;
        commit({
          status: "authorized",
          identity: result.data,
          email: session.user.email ?? "Cuenta administrativa",
        });
      } catch (error) {
        if (version !== generation.current || controller.signal.aborted) return;
        commit({
          status:
            error instanceof StudioApiError && error.status === 403
              ? "denied"
              : error instanceof StudioApiError && error.status === 401
                ? "expired"
                : "unavailable",
        });
      }
    },
    [commit, invalidate],
  );

  useEffect(() => {
    if (sharedSession.status === "restoring") return;
    signedOut.current = false;
    void verify(sharedSession.session);
    return invalidate;
  }, [sharedSession.session, sharedSession.status, verify, invalidate]);
  const retry = useCallback(() => {
    const client = studioSupabase();
    if (!client) return;
    invalidate();
    const version = generation.current;
    commit({ status: "restoring" });
    void client.auth
      .getSession()
      .then(({ data, error }) => {
        if (version !== generation.current) return;
        if (error) commit({ status: "unavailable" });
        else void verify(data.session);
      })
      .catch(() => {
        if (version === generation.current) commit({ status: "unavailable" });
      });
  }, [commit, invalidate, verify]);

  const signIn = useCallback(async (email: string, password: string) => {
    const client = studioSupabase();
    if (!client)
      return "El acceso todavía no está configurado. Contacta a la persona responsable del Studio.";
    signedOut.current = false;
    try {
      const { error } = await client.auth.signInWithPassword({
        email,
        password,
      });
      if (error)
        return error.status === 429
          ? "Demasiados intentos. Espera un momento antes de volver a intentar."
          : error.status === 0 || error.name === "AuthRetryableFetchError"
            ? "No pudimos conectar. Revisa tu conexión e inténtalo de nuevo."
            : "No pudimos iniciar sesión. Revisa tu correo y contraseña.";
      return null;
    } catch {
      return "No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.";
    }
  }, []);

  const signOut = useCallback(async () => {
    signedOut.current = true;
    invalidate();
    commit({ status: "anonymous" });
    const client = studioSupabase();
    if (client) {
      // Global revocation when online; the SDK also clears local credentials on offline failure.
      try {
        const { error } = await client.auth.signOut();
        if (error) await client.auth.signOut({ scope: "local" });
      } catch {
        await client.auth.signOut({ scope: "local" }).catch(() => undefined);
      }
    }
  }, [commit, invalidate]);

  const request = useCallback(
    async <T,>(
      path: string,
      options: {
        signal?: AbortSignal;
        method?: "GET" | "PATCH";
        body?: unknown;
      } = {},
    ): Promise<T> => {
      if (stateRef.current.status !== "authorized")
        throw new StudioApiError(403, "authorization_required");
      const version = generation.current;
      const client = studioSupabase();
      const session = await client?.auth.getSession();
      if (
        version !== generation.current ||
        stateRef.current.status !== "authorized"
      )
        throw new DOMException("Session changed", "AbortError");
      if (!session?.data.session || session.error) {
        invalidate();
        commit({ status: "expired" });
        throw new StudioApiError(401, "expired");
      }
      if (session.data.session.user.id !== stateRef.current.identity.user_id || currentSession().session?.user.id !== session.data.session.user.id)
        throw new DOMException("Session changed", "AbortError");
      const controller = new AbortController();
      const untrack = trackRequest(controller);
      pendingRequests.current.add(controller);
      const signal = options.signal
        ? AbortSignal.any([controller.signal, options.signal])
        : controller.signal;
      try {
        const response = await apiRequest<T>(path, session.data.session.access_token, {
          ...options,
          signal,
        });
        if (version !== generation.current || currentSession().session?.user.id !== session.data.session.user.id)
          throw new DOMException("Session changed", "AbortError");
        return response;
      } catch (error) {
        if (
          version === generation.current &&
          error instanceof StudioApiError &&
          [401, 403].includes(error.status)
        ) {
          invalidate();
          commit({ status: error.status === 401 ? "expired" : "denied" });
        }
        throw error;
      } finally {
        untrack();
        pendingRequests.current.delete(controller);
      }
    },
    [commit, invalidate],
  );
  const api: StudioApi = useMemo(
    () => ({
      dashboard: (signal?: AbortSignal) =>
        request<Envelope<DashboardData>>("/admin/dashboard", { signal }),
      orders: (query: OrdersQuery = {}, signal?: AbortSignal) => {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries(query))
          if (value !== undefined) params.set(key, String(value));
        return request<OrdersPage>(`/admin/orders?${params}`, { signal });
      },
      order: (id: string, signal?: AbortSignal) =>
        request<Envelope<AdminOrder>>(
          `/admin/orders/${encodeURIComponent(id)}`,
          { signal },
        ),
      status: (id: string, status: OrderStatus, signal?: AbortSignal) =>
        request<Envelope<AdminOrder>>(
          `/admin/orders/${encodeURIComponent(id)}/status`,
          { method: "PATCH", body: { status }, signal },
        ),
      paymentStatus: (
        id: string,
        payment_status: PaymentStatus,
        signal?: AbortSignal,
      ) =>
        request<Envelope<AdminOrder>>(
          `/admin/orders/${encodeURIComponent(id)}/payment-status`,
          { method: "PATCH", body: { payment_status }, signal },
        ),
    }),
    [request],
  );
  const visibleState: AuthState = state.status === "authorized" && state.identity.user_id !== sharedSession.session?.user.id ? {status: "checking"} : state;
  const value = { state: visibleState, signIn, signOut, retry, api };
  return <AuthContext value={value}>{children}</AuthContext>;
}
export function useStudioAuth() {
  const value = use(AuthContext);
  if (!value) throw new Error("StudioAuthProvider is required");
  return value;
}


