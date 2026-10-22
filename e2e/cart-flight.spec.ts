import { test, expect } from "@playwright/test";
for (const width of [390, 1440]) {
  test(`Cart flight ${width}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: width === 390, isMobile: width === 390, recordVideo: { dir: "artifacts/cart-flight-video", size: { width, height: 900 } } });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto("/producto/ameli/");
    const cta = page.locator(".product-detail-copy .quick-add-submit");
    const layer = page.locator(".cart-flight");
    const bag = page.locator(".cart-bag-receiver");
    await cta.click();
    await expect(layer).not.toBeVisible();
    await page.getByRole("button", { name: "Talla 7, 25 cm", exact: true }).click();
    await cta.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const before = await page.locator(".nav-actions").boundingBox();
    await bag.evaluate(node => { new MutationObserver(() => { if (node.hasAttribute("data-receiving")) node.setAttribute("data-test-received", "true"); }).observe(node, { attributes: true, attributeFilter: ["data-receiving"] }); });
    await cta.focus();
    await page.keyboard.press("Enter");
    await expect(layer).toBeVisible();
    await expect(page.getByRole("button", { name: "Carrito, 1 producto", exact: true })).toBeVisible();
    await expect(cta).toBeFocused();
    await page.screenshot({ path: `artifacts/cart-flight-${width}.png` });
    await expect(bag).toHaveAttribute("data-test-received", "true");
    await expect(layer).not.toBeVisible();
    expect(await page.locator(".nav-actions").boundingBox()).toEqual(before);
    await cta.click();
    await cta.click();
    await expect(page.getByRole("button", { name: "Carrito, 3 productos", exact: true })).toBeVisible();
    await expect(layer).not.toBeVisible();
    await cta.click();
    await page.evaluate(() => window.dispatchEvent(new Event("resize")));
    await expect(layer).not.toBeVisible();
    await cta.click();
    await page.mouse.wheel(0, 100);
    await expect(layer).not.toBeVisible();
    if (width === 390) {
      await page.locator(".atelier-related").scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      await page.locator(".atelier-floating button").tap();
      await expect(layer).toBeVisible();
      await expect(layer).not.toBeVisible();
    }
    await page.goto("/catalogo/");
    await page.locator('[data-product="ameli"] .portrait-add').click();
    const dialog = page.locator("#force-quick-add");
    await dialog.getByRole("radio", { name: "7", exact: true }).check();
    const submit = dialog.locator('button[type="submit"]');
    await submit.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    if (width === 390) await submit.tap(); else await submit.click();
    await expect(layer).toBeVisible();
    expect(await layer.evaluate(e => e.matches(":popover-open"))).toBe(true);
    await expect(dialog).toBeVisible();
    await expect(submit).toBeFocused();
    await page.screenshot({ path: `artifacts/cart-flight-dialog-${width}.png` });
    await expect(layer).not.toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    expect(errors).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await context.close();
  });
}
test("Cart flight reduced motion and route cancellation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/producto/ameli/");
  await page.getByRole("button", { name: "Talla 7, 25 cm", exact: true }).click();
  await page.locator(".product-detail-copy .quick-add-submit").click();
  await expect(page.locator(".cart-flight")).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Carrito, 1 producto", exact: true })).toBeVisible();
  await expect.poll(() => page.locator(".cart-bag-receiver").evaluate(e => getComputedStyle(e).transform)).toBe("none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await page.getByRole("button", { name: "Talla 7, 25 cm", exact: true }).click();
  await page.locator(".product-detail-copy .quick-add-submit").click();
  await expect(page.locator(".cart-flight")).toBeVisible();
  await page.getByRole("link", { name: "Volver a la colección", exact: false }).click();
  await expect(page.locator(".cart-flight")).not.toBeVisible();
});


