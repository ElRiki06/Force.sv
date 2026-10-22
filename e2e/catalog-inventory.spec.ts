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
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        product.name,
      );
      for (const color of product.colors) {
        await page
          .getByRole("group", { name: "Color fotografiado", exact: true })
          .getByRole("button", { name: color.name, exact: true })
          .click();
        for (let i = 0; i < color.photos.length; i++) {
          if (color.photos.length > 1)
            await page
              .getByRole("button", { name: `Vista ${i + 1}`, exact: true })
              .click();
          const photo = page
            .locator(".product-detail-photo img")
            .filter({ visible: true });
          await expect
            .poll(() =>
              page
                .locator(".product-detail-photo img")
                .evaluateAll((images) =>
                  images.some(
                    (image) =>
                      image instanceof HTMLImageElement &&
                      image.complete &&
                      image.naturalWidth > 0 &&
                      image.src.includes("/assets/products/"),
                  ),
                ),
            )
            .toBe(true);
          await expect(photo.last()).toHaveAttribute(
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
        await page
          .getByRole("button", { name: "Elegir talla y color" })
          .click();
        const quick = page.getByRole("dialog", {
          name: "Elige tu próximo paso",
        });
        await quick.getByRole("radio", { name: "10", exact: true }).check();
        await expect(
          quick.getByRole("radio", { name: "10", exact: true }),
        ).toHaveAccessibleDescription("27 cm");
        await quick
          .getByRole("button", { name: "Añadir al carrito", exact: true })
          .click();
        await expect(quick.getByRole("status")).toContainText(
          `${product.name} añadida`,
        );
        await page.keyboard.press("Escape");
        await expect(quick).not.toBeVisible();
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
    const cart = page.getByRole("dialog", { name: "Tu carrito" });
    await expect(cart.locator(".cart-line")).toHaveCount(6);
    for (const product of products.filter((p) => added.has(p.id)))
      await expect(cart.getByText(product.name, { exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  });
