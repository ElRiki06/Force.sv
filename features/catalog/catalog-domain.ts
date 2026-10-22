import type { Product } from "@/types/product";
export const attributeGroups = [
  "occasion",
  "height",
  "detail",
  "finish",
] as const;
export type AttributeGroup = (typeof attributeGroups)[number];
export type FilterGroup = AttributeGroup | "color";
export const groupLabels: Record<FilterGroup, string> = {
  color: "Color",
  occasion: "Estilo / Ocasión",
  height: "Altura del tacón",
  detail: "Detalles del diseño",
  finish: "Material / Acabado",
};
export type Sort = "featured" | "price-asc" | "price-desc";
export interface CatalogFilters {
  color: string[];
  occasion: string[];
  height: string[];
  detail: string[];
  finish: string[];
  min: string;
  max: string;
  q: string;
  sort: Sort;
}
export function readFilters(params: URLSearchParams): CatalogFilters {
  const list = (key: string) =>
    Array.from(new Set(params.getAll(key))).slice(0, 30);
  const price = (key: string) => {
    const value = params.get(key) ?? "";
    return /^\d{1,7}(\.\d{0,2})?$/.test(value) ? value : "";
  };
  const sort = params.get("sort");
  return {
    color: list("color"),
    occasion: list("occasion"),
    height: list("height"),
    detail: list("detail"),
    finish: list("finish"),
    min: price("min"),
    max: price("max"),
    q: (params.get("q") ?? "").slice(0, 120),
    sort: sort === "price-asc" || sort === "price-desc" ? sort : "featured",
  };
}
export const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function matchesQuery(product: Product, query: string) {
  const haystack = normalize(
    [
      product.name,
      product.categoryName,
      product.description,
      ...product.colors.map((c) => c.name),
      ...attributeGroups.flatMap((key) => product.attributes?.[key] ?? []),
    ].join(" "),
  );
  return normalize(query)
    .trim()
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}
export function filterProducts(
  products: readonly Product[],
  filters: CatalogFilters,
  category?: string,
): Product[] {
  const result = products.filter(
    (p) =>
      (!category || p.categorySlug === category) &&
      matchesQuery(p, filters.q) &&
      (!filters.color.length ||
        p.colors.some((c) => filters.color.includes(c.id))) &&
      attributeGroups.every(
        (group) =>
          !filters[group].length ||
          p.attributes?.[group].some((value) => filters[group].includes(value)),
      ) &&
      (filters.min === "" ||
        p.priceCents >= Math.round(Number(filters.min) * 100)) &&
      (filters.max === "" ||
        p.priceCents <= Math.round(Number(filters.max) * 100)),
  );
  if (filters.sort !== "featured")
    result.sort((a, b) =>
      filters.sort === "price-asc"
        ? a.priceCents - b.priceCents
        : b.priceCents - a.priceCents,
    );
  return result;
}
export function getFacets(products: readonly Product[]) {
  return {
    colors: Array.from(
      new Map(
        products
          .flatMap((p) => p.colors)
          .map((c) => [c.id, { id: c.id, name: c.name, hex: c.hex }]),
      ).values(),
    ),
    ...Object.fromEntries(
      attributeGroups.map((group) => [
        group,
        Array.from(
          new Set(products.flatMap((p) => p.attributes?.[group] ?? [])),
        ),
      ]),
    ),
  } as { colors: { id: string; name: string; hex: string }[] } & Record<
    AttributeGroup,
    string[]
  >;
}
