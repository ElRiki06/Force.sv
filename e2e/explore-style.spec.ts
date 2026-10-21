import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const width of [390, 1440]) {
  test(`Explora tu estilo: campaña, imágenes y enlaces a ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.goto("/");
    const section = page.getByRole("region", { name: "Explora tu estilo" });
    await expect(section).toBeAttached();
    expect(
      await section.evaluate((el) =>
        el.previousElementSibling?.classList.contains("home-hero"),
      ),
    ).toBe(true);
    for (const [slug, title] of [
      ["sandalias-planas", "Sandalias planas"],
      ["plataformas-y-cunas", "Plataformas y cuñas"],
      ["tacones", "Tacones"],
    ]) {
      const story = section.locator(`[data-style="${slug}"]`);
      await story.scrollIntoViewIfNeeded();
      await expect(story.getByRole("heading", { level: 3 })).toHaveText(title);
      for (const image of await story.getByRole("img").all()) {
        await expect
          .poll(() =>
            image.evaluate(
              (el: HTMLImageElement) => el.complete && el.naturalWidth > 0,
            ),
          )
          .toBe(true);
      }
      await page.waitForTimeout(750);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await page.screenshot({ path: `artifacts/explore-${slug}-${width}.png` });
      const link = story.getByRole("link");
      await link.focus();
      await expect(link).toBeFocused();
      expect(
        await story
          .locator(".style-discover")
          .evaluate((el) => getComputedStyle(el).outlineStyle),
      ).not.toBe("none");
      const action = await story.locator(".style-discover").boundingBox();
      expect(action!.y).toBeGreaterThan(90);
      expect(action!.y + action!.height).toBeLessThan(900);
      await story.screenshot({
        path: `artifacts/explore-scene-${slug}-${width}.png`,
      });
      await expect(link).toHaveAttribute(
        "href",
        new RegExp(`/catalogo/${slug}/?$`),
      );
    }
    const result = await new AxeBuilder({ page })
      .include("#explora-tu-estilo")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(result.violations).toEqual([]);
    await section.locator('[data-style="tacones"]').getByRole("link").click();
    await expect(page).toHaveURL(/\/catalogo\/tacones\/?$/);
    expect(errors).toEqual([]);
  });
}

test("Estilos visibles sin JavaScript y sin profundidad con movimiento reducido", async ({
  browser,
}) => {
  const context = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await page.goto("/");
  const depth = page.locator(".style-photo-depth").first();
  await depth.scrollIntoViewIfNeeded();
  const before = await depth.evaluate((el) => getComputedStyle(el).transform);
  await page.mouse.wheel(0, 120);
  await page.waitForTimeout(200);
  expect(await depth.evaluate((el) => getComputedStyle(el).transform)).toBe(
    before,
  );
  for (const width of [360, 430, 768, 1100]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await context.close();
  const staticContext = await browser.newContext({ javaScriptEnabled: false });
  const staticPage = await staticContext.newPage();
  await staticPage.goto("/");
  const section = staticPage.getByRole("region", { name: "Explora tu estilo" });
  await expect(section.getByRole("heading", { level: 3 })).toHaveCount(3);
  await expect(section.getByRole("link")).toHaveCount(3);
  await expect(section.getByRole("heading", { name: "Tacones" })).toBeVisible();
  await staticContext.close();
});

test("Profundidad acotada al scroll y navegación de planas y plataformas", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/");
  const story = page.locator('[data-style="sandalias-planas"]');
  await story.scrollIntoViewIfNeeded();
  await page.waitForTimeout(650);
  const depth = story.locator(".style-photo-depth");
  const before = await depth.evaluate((el) => getComputedStyle(el).transform);
  await page.mouse.wheel(0, 160);
  await expect
    .poll(() => depth.evaluate((el) => getComputedStyle(el).transform))
    .not.toBe(before);
  expect(
    Math.abs(
      await depth.evaluate(
        (el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42,
      ),
    ),
  ).toBeLessThanOrEqual(11);
  await expect
    .poll(() =>
      story
        .locator(".style-photo-reveal")
        .evaluate(
          (el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m11,
        ),
    )
    .toBe(1);
  for (const slug of ["sandalias-planas", "plataformas-y-cunas"]) {
    await page.locator(`[data-style="${slug}"]`).getByRole("link").click();
    await expect(page).toHaveURL(new RegExp(`/catalogo/${slug}/?$`));
    await page.goto("/");
  }
});
