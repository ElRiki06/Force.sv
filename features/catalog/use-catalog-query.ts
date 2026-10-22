"use client";
import { useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
const eventName = "force:catalog-query";
function subscribe(notify: () => void) {
  window.addEventListener(eventName, notify);
  window.addEventListener("popstate", notify);
  return () => {
    window.removeEventListener(eventName, notify);
    window.removeEventListener("popstate", notify);
  };
}
const snapshot = () => window.location.search;
const serverSnapshot = () => "";
// URL is the single source of truth. Synchronous subscriptions keep controlled
// checkboxes responsive while the App Router processes its own history update.
export function useCatalogQuery() {
  // Also observe router-owned changes (e.g. the search panel linking to the
  // same pathname with a new query), which do not emit popstate.
  useSearchParams();
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
export function replaceCatalogQuery(pathname: string, params: URLSearchParams) {
  const query = params.toString();
  window.history.replaceState(null, "", pathname + (query ? "?" + query : ""));
  window.dispatchEvent(new Event(eventName));
}
