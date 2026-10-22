import type { CSSProperties } from "react";
import {
  attributeGroups,
  groupLabels,
  getFacets,
  type CatalogFilters,
  type FilterGroup,
} from "../catalog-domain";
export function CatalogFilterControls({
  filters,
  facets,
  onToggle,
  onPrice,
  onClear,
}: {
  filters: CatalogFilters;
  facets: ReturnType<typeof getFacets>;
  onToggle: (group: FilterGroup, value: string) => void;
  onPrice: (key: "min" | "max", value: string) => void;
  onClear: (group: FilterGroup | "price") => void;
}) {
  return (
    <div className="catalog-filter-controls">
      <p className="filter-note">
        Precios y atributos de estilo, altura y acabado demostrativos.
        Composición de materiales pendiente de confirmar.
      </p>
      <details open>
        <summary>
          Color <span>{filters.color.length || ""}</span>
        </summary>
        <fieldset>
          <legend className="sr-only">Color</legend>
          {facets.colors.map((c) => (
            <label
              className="filter-option filter-color"
              key={c.id}
              style={{ "--swatch": c.hex } as CSSProperties}
            >
              <input
                type="checkbox"
                checked={filters.color.includes(c.id)}
                onChange={() => onToggle("color", c.id)}
              />
              <span className="filter-dot" aria-hidden="true" />
              {c.name}
            </label>
          ))}
        </fieldset>
        {filters.color.length ? (
          <button onClick={() => onClear("color")}>Limpiar Color</button>
        ) : null}
      </details>
      <details open>
        <summary>Precio en USD</summary>
        <div className="filter-price">
          <label>
            Mínimo USD
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={filters.min}
              onChange={(e) => onPrice("min", e.target.value)}
            />
          </label>
          <label>
            Máximo USD
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={filters.max}
              onChange={(e) => onPrice("max", e.target.value)}
            />
          </label>
        </div>
        {filters.min !== "" &&
        filters.max !== "" &&
        Number(filters.min) > Number(filters.max) ? (
          <p role="status">
            El mínimo supera al máximo. Ajusta el rango para ver resultados.
          </p>
        ) : null}
        {filters.min || filters.max ? (
          <button onClick={() => onClear("price")}>Limpiar Precio</button>
        ) : null}
      </details>
      {attributeGroups.map((group) => (
        <details key={group}>
          <summary>
            {groupLabels[group]} <span>{filters[group].length || ""}</span>
          </summary>
          <fieldset>
            <legend className="sr-only">
              {groupLabels[group]} (demostrativo)
            </legend>
            {facets[group].map((value) => (
              <label className="filter-option" key={value}>
                <input
                  type="checkbox"
                  checked={filters[group].includes(value)}
                  onChange={() => onToggle(group, value)}
                />
                {value}
              </label>
            ))}
          </fieldset>
          {filters[group].length ? (
            <button onClick={() => onClear(group)}>
              Limpiar {groupLabels[group]}
            </button>
          ) : null}
        </details>
      ))}
    </div>
  );
}
