import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { productRepository } from "@/services/catalog/product-repository";
import sources from "@/data/product-photo-sources.json";
import originalPhotoNames from "./fixtures/product-photo-originals.json";
describe("Inventario fotográfico completo", () => {
  it("incluye una vez cada foto aportada y genera todos los archivos responsive", () => {
    // Snapshot of the 27 owner-provided originals, independently inventoried
    // from Force/public/assets/ProductIMG. Works in a frontend-only checkout.
    const originals = [...originalPhotoNames].sort();
    expect(originals).toHaveLength(27);
    expect(new Set(originals).size).toBe(originals.length);
    const photos = productRepository
      .getProducts()
      .flatMap((p) => p.colors.flatMap((c) => c.photos));
    expect(photos.map((p) => p.sourceFile).sort()).toEqual(originals);
    expect(Object.values(sources).sort()).toEqual(originals);
    for (const photo of photos)
      for (const width of [480, 800, 1200])
        expect(
          existsSync(
            resolve(
              "public",
              photo.src.slice(1).replace("-1200.webp", `-${width}.webp`),
            ),
          ),
        ).toBe(true);
  });
  it("mantiene los favoritos y ofrece ficha y variantes únicas para los diez modelos", () => {
    const products = productRepository.getProducts();
    expect(products).toHaveLength(10);
    expect(new Set(products.map((p) => p.slug)).size).toBe(10);
    expect(productRepository.getFeaturedProducts().map((p) => p.id)).toEqual([
      "martina",
      "macarena",
      "ameli",
      "selene",
    ]);
    for (const product of products) {
      expect(productRepository.getProductBySlug(product.slug)).toBe(product);
      expect(product.attributes).toBeDefined();
      for (const color of product.colors)
        expect(
          product.variants
            .filter((v) => v.colorId === color.id)
            .map((v) => v.size),
        ).toEqual(["5", "6", "7", "8", "9", "10"]);
    }
  });
});
