import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const width of [390, 1440]) {
  test(`La joya flotante y sus paneles a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.goto("/");
    const header = page.getByRole("banner");
    const menu = page.getByRole("button", { name: "Abrir menú" });
    await expect(menu).toBeVisible();
    await expect(header).toHaveAttribute("data-floating", "false");
    const heroTop = await page
      .locator(".home-hero")
      .evaluate((el) => el.getBoundingClientRect().top + scrollY);
    await page.evaluate(() => scrollTo(0, 150));
    await expect(header).toHaveAttribute("data-floating", "true");
    await page.waitForTimeout(650);
    const controls = await header.locator(".nav-piece").all();
    for (const control of controls) {
      const box = await control.boundingBox();
      expect(box!.y).toBeGreaterThanOrEqual(0);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    }
    expect(
      await page
        .locator(".home-hero")
        .evaluate((el) => el.getBoundingClientRect().top + scrollY),
    ).toBe(heroTop);
    await page.screenshot({ path: `artifacts/navbar-floating-${width}.png` });

    for (const [trigger, title] of [
      ["Abrir menú", "Explora FORCÉ"],
      ["Buscar", "Encuentra tu próximo paso"],
      ["Carrito, 0 productos", "Mi selección"],
    ]) {
      const button = page.getByRole("button", { name: trigger, exact: true });
      await button.click();
      const dialog = page.getByRole("dialog", { name: title });
      await expect(dialog).toBeVisible();
      await expect(button).toHaveAttribute("aria-expanded", "true");
      await page.waitForTimeout(450);
      for (let index = 0; index < 10; index++) {
        await page.keyboard.press("Tab");
        expect(
          await dialog.evaluate((el) => el.contains(document.activeElement)),
        ).toBe(true);
      }
      for (let index = 0; index < 10; index++) {
        await page.keyboard.press("Shift+Tab");
        expect(
          await dialog.evaluate((el) => el.contains(document.activeElement)),
        ).toBe(true);
      }
      const scrollBefore = await page.evaluate(() => scrollY);
      // Exercise the web scrim/surface, outside the browser's scrollbar gutter.
      await page.mouse.move(width / 2, 700);
      await page.mouse.wheel(0, 250);
      await page.waitForTimeout(100);
      expect(await page.evaluate(() => scrollY)).toBe(scrollBefore);
      expect(
        await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze()
          .then((r) => r.violations),
      ).toEqual([]);
      if (trigger === "Buscar") {
        await dialog.getByRole("searchbox").fill("modelo-inexistente-10c2");
        await dialog
          .getByRole("button", { name: "Buscar en la colección" })
          .click();
        await expect(dialog.getByRole("status")).toContainText("0 resultados");
      }
      if (trigger.startsWith("Carrito"))
        await expect(
          dialog.getByText("Tu próximo paso empieza aquí."),
        ).toBeVisible();
      await page.screenshot({
        path: `artifacts/navbar-${trigger === "Buscar" ? "search" : trigger.startsWith("Carrito") ? "cart" : "menu"}-${width}.png`,
      });
      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();
      await expect(button).toBeFocused();
    }
    await menu.click();
    await page
      .getByRole("navigation", { name: "Explora la boutique" })
      .getByRole("link", { name: "Sandalias planas", exact: true })
      .click();
    await expect(page).toHaveURL(/\/catalogo\/sandalias-planas\/?$/);
    await expect(
      page.getByRole("heading", { level: 2, name: "Sandalias planas" }),
    ).toHaveText("Sandalias planas");
    await expect(page.getByRole("dialog")).not.toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  });
}

test("Transformación reversible, movimiento reducido y paneles rápidos", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.evaluate(() => scrollTo(0, 180));
  await expect(page.getByRole("banner")).toHaveAttribute(
    "data-floating",
    "true",
  );
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.getByRole("banner")).toHaveAttribute(
    "data-floating",
    "false",
  );
  for (let index = 0; index < 3; index++) {
    await page.getByRole("button", { name: "Buscar", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
  }
  for (const width of [360, 430, 768, 1280]) {
    await page.setViewportSize({ width, height: 700 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("Cierre por fondo y botón, interrupciones y rutas del menú", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  for (let index = 0; index < 3; index++) {
    await page.getByRole("button", { name: "Abrir menú" }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
  }
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await page.getByRole("button", { name: "Cerrar búsqueda" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.getByRole("button", { name: "Abrir menú" }).click();
  await page
    .locator("#force-menu .panel-scrim")
    .click({ position: { x: 5, y: 750 } });
  await expect(page.getByRole("dialog")).not.toBeVisible();
  for (const [label, destination] of [
    ["Catálogo", "/catalogo/"],
    ["Plataformas y cuñas", "/catalogo/plataformas-y-cunas/"],
    ["Tacones", "/catalogo/tacones/"],
    ["Preguntas frecuentes", "/preguntas-frecuentes/"],
    ["Inicio", "/"],
  ]) {
    await page.getByRole("button", { name: "Abrir menú" }).click();
    await page
      .getByRole("dialog")
      .getByRole("link", { name: label, exact: true })
      .click();
    await expect(page).toHaveURL(destination);
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});
