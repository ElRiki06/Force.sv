import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
for (const width of [390, 1440]) {
  test(`Cierre editorial y FAQ a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/");
    const steps = page.locator("#como-comprar");
    await steps.scrollIntoViewIfNeeded();
    await expect(steps.locator("li")).toHaveCount(3);
    await expect(
      steps.getByRole("link", { name: "Explorar colección", exact: true }),
    ).toHaveAttribute("href", /^\/catalogo\/?$/);
    await page.screenshot({ path: `artifacts/steps-${width}.png` });
    const footer = page.getByRole("contentinfo");
    await footer.scrollIntoViewIfNeeded();
    await expect(
      footer.getByRole("link", { name: "Instagram @force.sv" }),
    ).toHaveAttribute("href", "https://www.instagram.com/force.sv");
    for (const link of await footer.locator('a[href^="/"]').all()) {
      const href = await link.getAttribute("href");
      expect(
        (await page.request.get(href!.split("#")[0] || "/")).ok(),
      ).toBeTruthy();
    }
    expect(
      (
        await new AxeBuilder({ page })
          .include("#como-comprar")
          .include("footer")
          .analyze()
      ).violations,
    ).toEqual([]);
    await page.screenshot({ path: `artifacts/footer-${width}.png` });
    await footer
      .getByRole("link", { name: "Preguntas frecuentes", exact: true })
      .click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      /Preguntas.*frecuentes/,
    );
    const triggers = page.locator(".faq-trigger");
    await expect(triggers).toHaveCount(7);
    await triggers.first().focus();
    await page.keyboard.press("Enter");
    await expect(triggers.first()).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("ArrowDown");
    await expect(triggers.nth(1)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(triggers.nth(1)).toHaveAttribute("aria-expanded", "true");
    await expect(triggers.first()).toHaveAttribute("aria-expanded", "false");
    await page
      .getByRole("button", { name: "¿Cuál es la guía de tallas?" })
      .click();
    await expect(page.getByText("23.5 cm", { exact: true })).toBeVisible();
    await expect(page.getByText("27 cm", { exact: true })).toBeVisible();
    await page.screenshot({
      path: `artifacts/faq-${width}.png`,
      fullPage: true,
    });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.getByRole("button", { name: "¿A dónde hacen envíos?" }).click();
    await expect(
      page.getByText(/FORCÉ realiza envíos a todo El Salvador/),
    ).toBeVisible();
    await page
      .getByRole("navigation", { name: "Temas de preguntas frecuentes" })
      .getByRole("link", { name: "Cómo comprar" })
      .click();
    await expect(page).toHaveURL(/#como-comprar/);
    expect(errors).toEqual([]);
  });
}
