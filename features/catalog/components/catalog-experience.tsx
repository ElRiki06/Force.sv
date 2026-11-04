"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCatalogQuery, replaceCatalogQuery } from "../use-catalog-query";
import { useMemo, useState } from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "motion/react";
import { categories } from "@/data/categories";
import type { Product } from "@/types/product";
import { ProductPortrait } from "@/features/product/components/product-portrait";
import { QuickAddPanel } from "@/features/product/components/quick-add-panel";
import { AnimatedPanel } from "@/components/ui/animated-panel";
import { CatalogFilterControls } from "./catalog-filters";
import {
  attributeGroups,
  filterProducts,
  getFacets,
  readFilters,
  type FilterGroup,
} from "../catalog-domain";
import "./catalog.css";
export function CatalogExperience({
  products,
}: {
  products: readonly Product[];
}) {
  const pathname = usePathname();
  const params = new URLSearchParams(useCatalogQuery());
  const filters = readFilters(new URLSearchParams(params.toString()));
  const category = categories.find((c) =>
    pathname.replace(/\/$/, "").endsWith("/" + c.slug),
  );
  const reduced = useReducedMotion();
  const facets = useMemo(() => getFacets(products), [products]);
  const results = filterProducts(products, filters, category?.slug);
  const [sheet, setSheet] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [selection, setSelection] = useState({
    product: products[0],
    colorId: products[0]?.colors[0].id ?? "",
  });
  function update(key: string, value: string | string[]) {
    const next = new URLSearchParams(window.location.search);
    next.delete(key);
    for (const item of typeof value === "string" ? [value] : value)
      if (item) next.append(key, item);
    replaceCatalogQuery(pathname, next);
  }
  function toggle(group: FilterGroup, value: string) {
    update(
      group,
      filters[group].includes(value)
        ? filters[group].filter((item) => item !== value)
        : [...filters[group], value],
    );
  }
  function clearGroup(group: FilterGroup | "price") {
    if (group !== "price") update(group, []);
    else {
      const next = new URLSearchParams(params.toString());
      next.delete("min");
      next.delete("max");
      replaceCatalogQuery(pathname, next);
    }
  }
  function clear() {
    const next = new URLSearchParams();
    if (filters.sort !== "featured") next.set("sort", filters.sort);
    replaceCatalogQuery(pathname, next);
  }
  const groups: FilterGroup[] = ["color", ...attributeGroups];
  const chips = groups.flatMap((group) =>
    filters[group].map((value) => ({
      id: group + value,
      label:
        (group === "color"
          ? facets.colors.find((c) => c.id === value)?.name
          : value) ?? value,
      remove: () => toggle(group, value),
    })),
  );
  if (filters.min || filters.max)
    chips.push({
      id: "price",
      label: `USD ${filters.min || "0"} – ${filters.max || "sin límite"}`,
      remove: () => clearGroup("price"),
    });
  if (filters.q)
    chips.push({
      id: "query",
      label: `Búsqueda: ${filters.q}`,
      remove: () => update("q", ""),
    });
  const controls = (
    <CatalogFilterControls
      filters={filters}
      facets={facets}
      onToggle={toggle}
      onPrice={update}
      onClear={clearGroup}
    />
  );
  const query = params.toString();
  return (
    <main id="contenido" className="collection-page">
      <motion.header
        className="collection-intro"
        initial={false}
        animate={{ opacity: reduced ? 1 : [0.65, 1], y: reduced ? 0 : [8, 0] }}
        transition={{ duration: reduced ? 0 : 0.4 }}
      >
        <div>
          <p>Pasos del alma</p>
          <h1>La colección</h1>
        </div>
        <p className="collection-caption">
          Formas de ser.
          <br />
          Maneras de caminar.
        </p>
        <svg viewBox="0 0 700 100" aria-hidden="true">
          <path
            d="M0 65C180 -50 230 150 430 45S620 70 700 25"
            fill="none"
            stroke="currentColor"
            strokeWidth=".8"
          />
        </svg>
      </motion.header>
      <LayoutGroup id="catalog-categories">
        <nav
          className="collection-categories"
          aria-label="Categorías del catálogo"
        >
          {[{ slug: "", name: "Todos" }, ...categories].map((c) => {
            const active = (category?.slug ?? "") === c.slug;
            return (
              <Link
                prefetch={false}
                scroll={false}
                key={c.slug}
                href={
                  (c.slug ? `/catalogo/${c.slug}` : "/catalogo") +
                  (query ? "?" + query : "")
                }
                aria-current={active ? "page" : undefined}
              >
                {c.name}
                {active ? (
                  <motion.span
                    layoutId="category-line"
                    className="category-line"
                    transition={{
                      type: "spring",
                      stiffness: 350,
                      damping: 35,
                      duration: reduced ? 0 : undefined,
                    }}
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>
      </LayoutGroup>
      <div className="collection-toolbar">
        <button
          type="button"
          className="mobile-filter-trigger"
          onClick={() => setSheet(true)}
          aria-haspopup="dialog"
          aria-controls="force-filters"
        >
          Filtros{chips.length ? ` (${chips.length})` : ""}
        </button>
        <p role="status" aria-live="polite">
          {results.length} {results.length === 1 ? "producto" : "productos"}
        </p>
        <label>
          Ordenar
          <select
            aria-label="Ordenar"
            value={filters.sort}
            onChange={(e) => update("sort", e.target.value)}
          >
            <option value="featured">Destacados</option>
            <option value="price-asc">Precio: menor a mayor</option>
            <option value="price-desc">Precio: mayor a menor</option>
          </select>
        </label>
      </div>
      <div className="collection-body">
        <aside className="desktop-filters" aria-label="Filtros del catálogo">
          <div className="filter-title">
            <h2>Una elección muy tuya</h2>
            <button onClick={clear}>Limpiar filtros</button>
          </div>
          {controls}
        </aside>
        <section
          className="collection-results"
          aria-labelledby="collection-results-title"
        >
          <div className="collection-results-heading">
            <h2 id="collection-results-title">
              {category?.name ?? "Encuentra tu próximo par"}
            </h2>
            <p>Catálogo oficial FORCÉ · Ediciones seleccionadas.</p>
          </div>
          {chips.length ? (
            <div className="filter-chips" aria-label="Filtros activos">
              {chips.map((chip) => (
                <button
                  key={chip.id}
                  onClick={chip.remove}
                  aria-label={`Quitar ${chip.label}`}
                >
                  {chip.label}
                  <span aria-hidden="true"> ×</span>
                </button>
              ))}
              <button onClick={clear}>Limpiar todo</button>
            </div>
          ) : null}
          <div className="collection-grid">
            <AnimatePresence initial={false} mode="popLayout">
              {results.map((product) => (
                <motion.div
                  key={product.id}
                  layout={reduced ? false : "position"}
                  initial={{ opacity: 0, y: reduced ? 0 : 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.22 }}
                >
                  <ProductPortrait
                    product={product}
                    variant="standard"
                    imageSizes="(min-width: 1200px) 25vw, (min-width: 900px) 34vw, 45vw"
                    onQuickAdd={(product, colorId) => {
                      setSelection({ product, colorId });
                      setQuickOpen(true);
                    }}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          {!results.length ? (
            <div className="collection-empty">
              <p className="empty-signature">Un pequeño desvío.</p>
              <h3>
                {category?.slug === "tacones" && !chips.length
                  ? "Los tacones aún no están publicados."
                  : "Tu próximo par puede estar a un filtro de distancia."}
              </h3>
              <p>
                {chips.length
                  ? "Prueba con otro color o amplía el rango de precio."
                  : "Mientras preparamos esta selección, descubre los pares disponibles."}
              </p>
              {chips.length ? (
                <button className="collection-button" onClick={clear}>
                  Limpiar filtros
                </button>
              ) : null}
              <Link prefetch={false} href="/catalogo">
                Ver toda la colección
              </Link>
            </div>
          ) : null}
        </section>
      </div>
      <AnimatedPanel
        id="force-filters"
        placement="filters"
        title="Una elección muy tuya"
        open={sheet}
        onClose={() => setSheet(false)}
      >
        <div className="filter-sheet-scroll">{controls}</div>
        <div className="filter-sheet-actions">
          <button onClick={clear}>Limpiar filtros</button>
          <button className="collection-button" onClick={() => setSheet(false)}>
            Ver {results.length} {results.length === 1 ? "producto" : "productos"}
          </button>
        </div>
      </AnimatedPanel>
      {selection.product ? (
        <QuickAddPanel
          product={selection.product}
          initialColorId={selection.colorId}
          open={quickOpen}
          onClose={() => setQuickOpen(false)}
        />
      ) : null}
    </main>
  );
}
