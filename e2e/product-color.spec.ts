import { expect, test } from "@playwright/test";

for (const width of [390, 1440]) {
  test(`solo el color activo se anuncia seleccionado ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/producto/martina/");
    const colors = page.locator(".atelier-colors");
    await expect(colors.getByRole("button", { pressed: true })).toHaveCount(1);
    await expect(colors.getByRole("button", { name: "Color Dorado", exact: true })).toHaveAttribute("aria-pressed", "true");
    for (const name of ["Café", "Negro", "Dorado"]) {
      await colors.getByRole("button", { name: `Color ${name}`, exact: true }).click();
      await expect(colors.getByRole("button", { pressed: true })).toHaveCount(1);
      await expect(colors.getByRole("button", { pressed: true })).toHaveAccessibleName(`Color ${name}`);
      await expect(colors).toContainText(name);
      await expect(colors.locator("button > i")).toHaveCount(1);
      await expect.poll(() => colors.locator("button > i").evaluate((ring) => {
        const indicator = ring.getBoundingClientRect();
        const button = ring.closest("button")!.getBoundingClientRect();
        return Math.abs(indicator.x + indicator.width / 2 - button.x - button.width / 2);
      })).toBeLessThan(1);
    }
    await page.screenshot({ path: `artifacts/product-color-${width}.png`, fullPage: true });
  });
}
