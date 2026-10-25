import { describe, expect, it } from "vitest";
import {
  commercialTransitions,
  paymentTransitions,
  validOrderId,
  orderDetailHref,
} from "../features/studio/atelier-domain";
describe("Contrato Order Atelier", () => {
  it("refleja únicamente las transiciones de los enums Laravel", () => {
    expect(commercialTransitions).toEqual({
      new: ["contacted", "cancelled"],
      contacted: ["confirmed", "cancelled"],
      confirmed: ["shipped", "cancelled"],
      shipped: ["delivered"],
      delivered: [],
      cancelled: [],
    });
    expect(paymentTransitions).toEqual({
      unverified: ["pending"],
      pending: ["verified"],
      verified: [],
    });
  });
  it("valida UUID y mantiene el contexto en una ruta estática", () => {
    expect(validOrderId("00000000-0000-4000-8000-000000000001")).toBe(true);
    for (const id of ["", "../orders", "not-a-uuid", "123", "<script>"])
      expect(validOrderId(id)).toBe(false);
    const url = new URL(
      orderDetailHref(
        "00000000-0000-4000-8000-000000000001",
        "?page=2&status=new&sort=subtotal",
      ),
      "https://force.test",
    );
    expect(url.pathname).toBe("/admin/pedidos/");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.get("status")).toBe("new");
    expect(url.searchParams.get("sort")).toBe("subtotal");
  });
});
