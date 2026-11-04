import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { productRepository } from "@/services/catalog/product-repository";
const products = productRepository.getProducts();
const added = new Set([
  "alice",
  "halie",
  "ocean",
  "teresa",
  "ibizas",
  "blossom",
]);
for (const width of [390, 1440])
  test(`Inventario completo: fotos, fichas y compra ${width}`, async ({
    page,
  }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
    });
    await page.goto("/catalogo/");
    await expect(page.locator(".collection-grid article")).toHaveCount(10);
    await page.screenshot({
      path: `artifacts/complete-collection-${width}.png`,
      fullPage: true,
    });
    let count = 0;
    for (const product of products) {
      const response = await page.goto(`/producto/${product.slug}/`);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(
        product.name,
      );
      for (const color of product.colors) {
        await page
          .getByRole("button", { name: `Color ${color.name}`, exact: true })
          .click();
        const gallery = page.getByRole("region", { name: `Fotografías de ${product.name}`, exact: true });
        for (let i = 0; i < color.photos.length; i++) {
          const thumbnail = gallery.getByRole("button", { name: `Fotografía ${i + 1}`, exact: true });
          await thumbnail.click();
          await expect(thumbnail).toHaveAttribute("aria-pressed", "true");
          const photo = gallery.locator(".atelier-slide").nth(i).locator("img");
          await expect(photo).toBeInViewport();
          await expect
            .poll(() => photo.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0 && image.src.includes("/assets/products/")))
            .toBe(true);
          await expect(photo).toHaveAttribute(
            "alt",
            color.photos[i].alt,
          );
        }
      }
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBeTruthy();
      if (added.has(product.id)) {
        const variant = product.variants.find((variant) => variant.size === "10" && variant.available)!;
        const color = product.colors.find((color) => color.id === variant.colorId)!;
        await page
          .getByRole("button", { name: `Color ${color.name}`, exact: true })
          .click();
        await page.getByRole("button", { name: "Talla 10, 27 cm", exact: true }).click();
        await expect(page.getByRole("button", { name: "Talla 10, 27 cm", exact: true })).toHaveAttribute("aria-pressed", "true");
        await page.locator(".product-detail-copy")
          .getByRole("button", { name: "Añadir al carrito", exact: true })
          .click();
        await expect(page.locator("#atelier-feedback")).toContainText(
          `${product.name} añadida`,
        );
        count++;
        await expect(
          page.getByRole("button", {
            name: `Carrito, ${count} ${count === 1 ? "producto" : "productos"}`,
            exact: true,
          }),
        ).toBeVisible();
      }
      if (product.id === "ibizas") {
        await page.screenshot({
          path: `artifacts/ibizas-detail-${width}.png`,
          fullPage: true,
        });
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual(
          [],
        );
      }
    }
    await page.reload();
    await page
      .getByRole("button", { name: "Carrito, 6 productos", exact: true })
      .click();
    const cart = page.getByRole("dialog", { name: "Mi selección" });
    await expect(cart.locator(".cart-line")).toHaveCount(6);
    for (const product of products.filter((p) => added.has(p.id)))
      await expect(cart.getByText(product.name, { exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  });
