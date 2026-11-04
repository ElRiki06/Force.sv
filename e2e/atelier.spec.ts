import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
for (const width of [390, 1440]) {
  test(`Atelier ${width}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: width === 390, isMobile: width === 390 });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/producto/ameli/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Amelí");
    for (const i of [2,3,1]) {
      await page.getByRole("button", { name: `Fotografía ${i}`, exact: true }).click();
      await expect(page.getByRole("button", { name: `Fotografía ${i}`, exact: true })).toHaveAttribute("aria-pressed", "true");
    }
    await page.getByRole("button", { name: /Ampliar fotografía 1/ }).click();
    await expect(page.getByRole("dialog", { name: /Visor/ })).toBeVisible();
    await page.getByRole("button", { name: "Ampliar", exact: true }).click();
    await expect(page.locator(".atelier-zoom-area")).toHaveClass(/is-zoomed/);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: /Visor/ })).not.toBeVisible();
    await page.locator(".product-detail-copy").getByRole("button", { name: /Añadir al carrito/ }).click();
    await expect(page.locator("#atelier-feedback")).toContainText("Elige una talla");
    await page.getByRole("button", { name: "Color Dorado", exact: true }).click();
    await expect(page.getByRole("button", { name: "Fotografía 1", exact: true })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Talla 7, 25 cm", exact: true }).click();
    await page.locator(".product-detail-copy").getByRole("button", { name: /Añadir al carrito/ }).click();
    await expect(page.locator("#atelier-feedback")).toContainText("añadida a tu carrito");
    await expect(page.getByRole("button", { name: "Carrito, 1 producto", exact: true })).toBeVisible();
    await page.getByRole("button", { name: /Envíos y formas de pago/ }).click();
    await expect(page.getByText("Envíos a todo El Salvador. Coordinamos el pago mediante transferencia bancaria anticipada o contra entrega en efectivo al momento de recibir tu paquete.")).toBeVisible();
    await page.locator(".atelier-related").scrollIntoViewIfNeeded();
    if (width === 390) {
      await expect(page.locator(".atelier-floating")).toBeVisible();
      await page.locator(".atelier-floating button").click();
      await expect(page.getByRole("button", { name: "Carrito, 2 productos", exact: true })).toBeVisible();
      await page.locator(".product-detail-copy .quick-add-submit").scrollIntoViewIfNeeded();
      await expect(page.locator(".atelier-floating")).toHaveCount(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const axe = await new AxeBuilder({ page }).include(".product-detail").analyze();
    expect(axe.violations).toEqual([]);
    await page.screenshot({ path: `artifacts/atelier-${width}.png`, fullPage: true });
    expect(errors).toEqual([]);
    await page.locator(".atelier-related .portrait-image-link").first().click();
    await expect(page).not.toHaveURL(/producto\/ameli/);
    await context.close();
  });
}
test("Atelier reduced motion and unavailable variant", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/producto/martina/");
  await page.getByRole("button", { name: "Color Negro", exact: true }).click();
  await expect(page.getByRole("button", { name: "Talla 8, 25.5 cm", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Talla 10, 27 cm", exact: true }).focus();
  await page.keyboard.press("Enter");
  await page.locator(".product-detail-copy .quick-add-submit").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#atelier-feedback")).toContainText("añadida");
});
