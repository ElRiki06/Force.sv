import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { AnimatedPanel } from "@/components/ui/animated-panel";
import { NavIcon } from "@/components/ui/nav-icon";
import { categoryLinks } from "@/lib/navigation";
import {
  catalogService,
  type CatalogService,
  type SearchResult,
} from "@/services/catalog/catalog-service";

type SearchState = { status: "idle" | "loading" | "error" } | SearchResult;

export function SearchPanel({
  open,
  onClose,
  service = catalogService,
}: {
  open: boolean;
  onClose: () => void;
  service?: CatalogService;
}) {
  const [state, setState] = useState<SearchState>({ status: "idle" });
  const request = useRef<AbortController | null>(null);
  const close = () => {
    request.current?.abort();
    setState({ status: "idle" });
    onClose();
  };
  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = String(
      new FormData(event.currentTarget).get("q") ?? "",
    ).trim();
    if (!query) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setState({ status: "loading" });
    try {
      const result = await service.searchProducts(query, controller.signal);
      if (!controller.signal.aborted) setState(result);
    } catch {
      if (!controller.signal.aborted) setState({ status: "error" });
    }
  }
  return (
    <AnimatedPanel
      id="force-search"
      open={open}
      onClose={close}
      title="Encuentra tu próximo paso"
      placement="search"
    >
      <form role="search" onSubmit={search} className="search-form">
        <label htmlFor="catalog-query">¿Qué estás buscando?</label>
        <div className="search-field">
          <NavIcon name="search" />
          <input
            id="catalog-query"
            name="q"
            type="search"
            required
            maxLength={120}
            autoComplete="off"
            placeholder="Prueba con sandalias…"
            onChange={() => {
              request.current?.abort();
              setState({ status: "idle" });
            }}
          />
          <button
            className="search-submit"
            type="submit"
            aria-label="Buscar en la colección"
            disabled={state.status === "loading"}
          >
            {state.status === "loading" ? "Buscando…" : "Buscar"}
          </button>
        </div>
      </form>
      <div role="status" className="search-status" aria-live="polite">
        {state.status === "not-published" ? (
          <p>
            El catálogo aún está en preparación. Pronto podrás buscar «
            {state.query}» aquí.
          </p>
        ) : state.status === "error" ? (
          <p>No pudimos consultar la colección. Inténtalo de nuevo.</p>
        ) : null}
      </div>
      <p className="search-suggestions-title">Explora a tu manera</p>
      <nav
        className="search-suggestions"
        aria-label="Categorías de la colección"
      >
        {categoryLinks.map(({ href, label }) => (
          <Link key={href} href={href} prefetch={false} onClick={close}>
            {label}
          </Link>
        ))}
      </nav>
    </AnimatedPanel>
  );
}
