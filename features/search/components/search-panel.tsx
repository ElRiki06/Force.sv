import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { AnimatedPanel } from "@/components/ui/animated-panel";
import { NavIcon } from "@/components/ui/nav-icon";
import { categoryLinks } from "@/lib/navigation";
import { replaceCatalogQuery } from "@/features/catalog/use-catalog-query";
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
        {state.status === "success" ? (
          <p>
            {state.products.length}{" "}
            {state.products.length === 1 ? "resultado" : "resultados"} para «
            {state.query}»
            {!state.products.length
              ? ". Prueba con otro nombre, color o estilo."
              : "."}
          </p>
        ) : state.status === "error" ? (
          <p>No pudimos consultar la colección. Inténtalo de nuevo.</p>
        ) : null}
      </div>
      {state.status === "success" ? (
        <div className="search-catalog-results">
          {state.products.map((product) => (
            <Link
              key={product.id}
              href={`/producto/${product.slug}`}
              prefetch={false}
              onClick={close}
            >
              {product.name} · {product.categoryName}
            </Link>
          ))}
          <Link
            href={`/catalogo?q=${encodeURIComponent(state.query)}`}
            prefetch={false}
            onClick={(event) => {
              // A search on the open catalog only changes local URL state;
              // avoid a router transition and keep the existing gallery mounted.
              if (window.location.pathname.replace(/\/$/, "") === "/catalogo" && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) {
                event.preventDefault();
                replaceCatalogQuery(window.location.pathname, new URLSearchParams({ q: state.query }));
              }
              close();
            }}
          >
            Ver resultados en la colección
          </Link>
        </div>
      ) : null}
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
