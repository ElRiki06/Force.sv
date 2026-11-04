import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
for (const width of [390, 1440]) {
  test(`Colección: filtros, categorías, búsqueda y carrito ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto("/catalogo/");
    await expect(page.locator(".collection-grid article")).toHaveCount(10);
    await page.screenshot({
      path: `artifacts/catalog-${width}.png`,
      fullPage: true,
      caret: "initial",
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    const mobile = width < 900;
    const controls = mobile
      ? page.getByRole("dialog", { name: "Una elección muy tuya" })
      : page.getByRole("complementary", { name: "Filtros del catálogo" });
    if (mobile)
      await page.getByRole("button", { name: "Filtros", exact: true }).click();
    await controls.getByLabel("Dorado", { exact: true }).check();
    await controls
      .getByText("Estilo / Ocasión", { exact: false })
      .first()
      .click();
    await controls.getByLabel("Diario", { exact: true }).check();
    await controls.getByLabel("Mínimo USD").fill("30");
    await expect(page.locator(".collection-grid article")).toHaveCount(1);
    await controls
      .getByText("Altura del tacón", { exact: false })
      .first()
      .click();
    await controls.getByLabel("Alto", { exact: true }).check();
    await expect(page.locator(".collection-grid article")).toHaveCount(0);
    await controls
      .getByRole("button", { name: "Limpiar Altura del tacón" })
      .click();
    await controls
      .getByText("Detalles del diseño", { exact: false })
      .first()
      .click();
    await controls.getByLabel("Hebillas", { exact: true }).check();
    await controls
      .getByText("Material / Acabado", { exact: false })
      .first()
      .click();
    await controls.getByLabel("Texturizado", { exact: true }).check();
    await expect(page.locator(".collection-grid article")).toHaveCount(0);
    await controls
      .getByRole("button", { name: "Limpiar Material / Acabado" })
      .click();
    await controls
      .getByRole("button", { name: "Limpiar Detalles del diseño" })
      .click();
    if (mobile) {
      await expect(
        controls.getByRole("button", { name: "Ver 1 producto" }),
      ).toBeVisible();
      await page.screenshot({ path: `artifacts/catalog-filters-${width}.png` });
      expect(
        (await new AxeBuilder({ page }).include("#force-filters").analyze())
          .violations,
      ).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(
        page.getByRole("button", { name: /^Filtros/ }),
      ).toBeFocused();
    }
    await page.getByRole("button", { name: "Quitar Dorado" }).click();
    await expect(page.locator(".collection-grid article")).toHaveCount(1);
    await page
      .getByRole("navigation", { name: "Categorías del catálogo" })
      .getByRole("link", { name: "Plataformas y cuñas" })
      .click();
    await expect(page.locator(".collection-empty")).toBeVisible();
    await expect(page).toHaveURL(/occasion=Diario/);
    await page
      .getByRole("button", { name: "Limpiar todo", exact: true })
      .click();
    await expect(page.locator(".collection-grid article")).toHaveCount(6);
    await page
      .getByRole("navigation", { name: "Categorías del catálogo" })
      .getByRole("link", { name: "Todos", exact: true })
      .click();
    await expect(page).toHaveURL(/\/catalogo\/$/);
    await expect(page.locator(".collection-grid article")).toHaveCount(10);
    await page.getByLabel("Ordenar", { exact: true }).selectOption("price-asc");
    await expect(
      page.locator(".collection-grid article").first(),
    ).toHaveAttribute("data-product", "ameli");
    await page.reload();
    await expect(page.getByLabel("Ordenar", { exact: true })).toHaveValue(
      "price-asc",
    );
    await page.getByRole("button", { name: "Añadir Amelí al carrito" }).click();
    const quick = page.getByRole("dialog", { name: "Elige tu próximo paso" });
    await quick.getByRole("radio", { name: "7", exact: true }).check();
    await quick
      .getByRole("button", { name: "Añadir al carrito", exact: true })
      .click();
    await expect(quick.getByRole("status")).toContainText("añadida");
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: /Carrito, 1 producto/ }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Buscar", exact: true }).click();
    await page.getByRole("searchbox").fill("ameli");
    await page.getByRole("button", { name: "Buscar en la colección" }).click();
    const search = page.getByRole("dialog", {
      name: "Encuentra tu próximo paso",
    });
    await expect(search.getByRole("status")).toContainText("1 resultado");
    await search
      .getByRole("link", { name: "Ver resultados en la colección" })
      .click();
    await expect(page.locator(".collection-grid article")).toHaveCount(1);
    await expect(page.locator(".collection-grid article")).toHaveAttribute(
      "data-product",
      "ameli",
    );
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.getByRole("button", { name: /Quitar Búsqueda/ }).click();
    await page
      .getByRole("navigation", { name: "Categorías del catálogo" })
      .getByRole("link", { name: "Tacones", exact: true })
      .click();
    await expect(
      page.locator('.collection-grid article[data-product="alice"]'),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });
}
