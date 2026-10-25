import { describe, expect, it } from "vitest";
import {
  parseOrdersQuery,
  validReference,
  formatOrderDate,
} from "../features/studio/order-domain";
describe("Contrato de consultas de pedidos", () => {
  it("conserva exclusivamente los parámetros documentados", () => {
    const result = parseOrdersQuery(
      new URLSearchParams(
        "status=confirmed&payment_status=pending&reference=demo-abc&sort=subtotal&page=2&per_page=999&email=private",
      ),
    );
    expect(result).toEqual({
      invalid: false,
      query: {
        status: "confirmed",
        payment_status: "pending",
        reference: "DEMO-ABC",
        sort: "subtotal",
        page: 2,
        per_page: 12,
      },
    });
  });
  it("bloquea valores no admitidos sin construir consultas arbitrarias", () => {
    for (const value of [
      "page=0",
      "page=10001",
      "page=1.5",
      "sort=email",
      "status=paid",
      "payment_status=complete",
      "reference=%25",
    ])
      expect(parseOrdersQuery(new URLSearchParams(value)).invalid).toBe(true);
    expect(parseOrdersQuery(new URLSearchParams()).query).toEqual({
      sort: "-created_at",
      page: 1,
      per_page: 12,
    });
  });
  it("respeta la validación de referencia y fechas nulas", () => {
    expect(validReference("DEMO-ABC-123")).toBe(true);
    expect(validReference("DEMO-" + "A".repeat(36))).toBe(false);
    expect(validReference("%SQL")).toBe(false);
    expect(formatOrderDate(null)).toBe("Fecha no disponible");
  });
});
