import { test, expect, type Locator } from "@playwright/test";

async function expectPhoto(card: Locator, counter: string, file: string) {
  await expect(card.locator(".portrait-photo-toggle")).toHaveText(counter);
  const image = card.locator(`img[src$="/${file}-1200.webp"]`);
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
  await expect.poll(() => image.locator("..").evaluate(element => getComputedStyle(element).opacity)).toBe("1");
}

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test.describe(`Fotografías táctiles ${reducedMotion}`, () => {
    test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion });
    test("recorre todas las vistas y reinicia al cambiar color", async ({ page }) => {
      await page.goto("/catalogo/");
      for (const [id, files] of [
        ["macarena", ["macarena-main", "macarena-detail", "macarena-side"]],
        ["ameli", ["ameli-blue", "ameli-detail", "ameli-palette"]],
      ] as const) {
        const card = page.locator(`[data-product="${id}"]`);
        await card.scrollIntoViewIfNeeded();
        await expectPhoto(card, "1 / 3", files[0]);
        for (let cycle = 0; cycle < 2; cycle++) {
          for (const index of [1, 2, 0]) {
            await card.locator(".portrait-photo-toggle").tap();
            await expectPhoto(card, `${index + 1} / 3`, files[index]);
          }
        }
      }
      const ameli = page.locator('[data-product="ameli"]');
      await ameli.locator(".portrait-photo-toggle").tap();
      await expectPhoto(ameli, "2 / 3", "ameli-detail");
      await ameli.getByRole("button", { name: "Ver Amelí en Dorado", exact: true }).tap();
      await expectPhoto(ameli, "1 / 2", "ameli-gold");
      await ameli.locator(".portrait-photo-toggle").tap();
      await expectPhoto(ameli, "2 / 2", "ameli-gold-detail");
      await ameli.locator(".portrait-photo-toggle").tap();
      await expectPhoto(ameli, "1 / 2", "ameli-gold");
    });
  });
}

test("El hover de escritorio conserva su vista previa", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/catalogo/");
  const card = page.locator('[data-product="macarena"]');
  await card.scrollIntoViewIfNeeded();
  await page.mouse.move(2, 400);
  await expectPhoto(card, "1 / 3", "macarena-main");
  await card.locator(".portrait-frame").hover();
  await expectPhoto(card, "2 / 3", "macarena-detail");
  await page.mouse.move(2, 400);
  await expectPhoto(card, "1 / 3", "macarena-main");
});
