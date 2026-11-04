import { expect, it } from "vitest";
import { safeReturn } from "@/features/customer/contracts";

it("preserves boutique destinations, filters and fragments", () => {
  for (const path of ["/", "/catalogo/?color=dorado#coleccion", "/catalogo/tacones/", "/producto/martina/", "/preguntas-frecuentes/#pedidos", "/pedido/", "/cuenta/pedidos/?id=fixture"]) expect(safeReturn(path)).toBe(path);
});
it("rejects external, encoded, administrative and auth destinations", () => {
  for (const path of ["https://evil.test", "//evil.test", "/\\evil.test", "/%2f%2fevil.test", "/catalogo/../admin/", "/catalogo/%2e%2e/admin/", "/admin/", "/cuenta/ingresar/", "/cuenta/callback/?code=x", "/cuenta/recuperar/", "/unknown/", "/catalogo/\n"]) expect(safeReturn(path)).toBe("/cuenta/");
});
