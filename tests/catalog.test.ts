import { describe, it, expect } from "vitest";
import { productRepository } from "@/services/catalog/product-repository";
import { catalogService } from "@/services/catalog/catalog-service";
import {
  filterProducts,
  getFacets,
  readFilters,
} from "@/features/catalog/catalog-domain";
const products = productRepository.getProducts();
const filters = (query: string) => readFilters(new URLSearchParams(query));
describe("Catálogo", () => {
  it("combina OR dentro de grupos y AND entre grupos, precio y categoría", () => {
    expect(
      filterProducts(
        products,
        filters("color=gold&color=rose&occasion=Diario&max=35"),
      ).map((p) => p.id),
    ).toEqual(["martina", "ameli"]);
    expect(
      filterProducts(
        products,
        filters("color=gold&occasion=Diario&min=30"),
        "sandalias-planas",
      ).map((p) => p.id),
    ).toEqual(["martina"]);
    expect(
      filterProducts(products, filters("height=Alto&finish=Liso")),
    ).toHaveLength(0);
  });
  it("ordena sin mutar el repositorio y permite rangos vacíos o invertidos", () => {
    expect(
      filterProducts(products, filters("sort=price-asc")).map(
        (p) => p.priceCents,
      ),
    ).toEqual([2900, 3200, 3800, 4200, 4500, 4600, 4800, 4900, 5200, 5400]);
    expect(filterProducts(products, filters("sort=price-desc"))[0].id).toBe(
      "teresa",
    );
    expect(products[0].id).toBe("martina");
    expect(filterProducts(products, filters("min=50&max=20"))).toHaveLength(0);
    expect(
      readFilters(new URLSearchParams("min=NaN&max=-1&sort=fake")).sort,
    ).toBe("featured");
  });
  it("deriva facetas de productos y busca sin acentos", async () => {
    expect(getFacets(products).colors.map((c) => c.id)).toContain("blue");
    expect(filterProducts(products, filters("q=ameli"))[0].name).toBe("Amelí");
    expect(
      (await catalogService.searchProducts("celeste")).products.map(
        (p) => p.id,
      ),
    ).toEqual(["ameli"]);
    expect(
      filterProducts(products, filters(""), "tacones").map((p) => p.id),
    ).toEqual(["alice"]);
  });
});
