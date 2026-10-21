import { describe, expect, it } from "vitest";
import { cartSubtotal, sanitizeCart } from "@/features/cart/cart-domain";
import {
  productRepository,
  getSizeGuide,
} from "@/services/catalog/product-repository";

const pair = {
  productId: "martina",
  variantId: "martina-black-7",
  quantity: 2,
};
describe("Reglas y recuperación del carrito DEMO", () => {
  it("agrupa únicamente la misma variante y conserva tallas y colores diferentes", () => {
    const items = sanitizeCart([
      pair,
      pair,
      { ...pair, variantId: "martina-gold-7" },
      { ...pair, variantId: "martina-black-6" },
    ]);
    expect(items).toHaveLength(3);
    expect(items[0].quantity).toBe(4);
  });
  it("descarta IDs obsoletos, tallas no disponibles y cantidades inválidas", () => {
    expect(
      sanitizeCart([
        null,
        {},
        { ...pair, quantity: -1 },
        { ...pair, quantity: 1.5 },
        { ...pair, quantity: Infinity },
        { ...pair, variantId: "martina-black-8" },
        { ...pair, productId: "inexistente" },
      ]),
    ).toEqual([]);
  });
  it("limita cantidades persistidas y calcula con precios actuales, nunca copias de localStorage", () => {
    expect(sanitizeCart([{ ...pair, quantity: 1000 }, pair])[0].quantity).toBe(
      99,
    );
    expect(cartSubtotal([{ ...pair, price: 1 } as typeof pair])).toBe(6400);
    expect(cartSubtotal([])).toBe(0);
  });
  it("acepta únicamente estructuras de persistencia conocidas", () => {
    expect(sanitizeCart("corrupto")).toEqual([]);
    expect(sanitizeCart({ items: [pair] })).toEqual([]);
  });
  it("respeta la guía de tallas proporcionada y productos sin IDs de variante duplicados", () => {
    expect(getSizeGuide().map((size) => `${size.value}:${size.cm}`)).toEqual([
      "5:23.5",
      "6:24",
      "7:25",
      "8:25.5",
      "9:26",
      "10:27",
    ]);
    for (const product of productRepository.getFeaturedProducts()) {
      expect(new Set(product.variants.map((variant) => variant.id)).size).toBe(
        product.variants.length,
      );
      expect(product.priceCents).toBeGreaterThan(0);
    }
  });
});
