import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const width of [390, 1440]) {
  test(`Hero editorial accesible a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Alma en movimiento",
    );
    const cta = page.locator(".home-hero").getByRole("link", {
      name: "Explorar colección",
      exact: true,
    });
    await expect(cta).toHaveAttribute("href", /^\/catalogo\/?$/);
    await expect(page.locator(".hero-photo img")).toBeVisible();
    await expect
      .poll(() =>
        page
          .locator(".hero-photo img")
          .evaluate(
            (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
          ),
      )
      .toBe(true);
    await page.evaluate(() => document.fonts.ready);
    const logo = await page.locator(".brand-mark").boundingBox();
    expect(logo).not.toBeNull();
    expect(Math.abs(logo!.width - logo!.height)).toBeLessThan(1);
    // The finite entrance has finished before visual/accessibility inspection.
    await page.waitForTimeout(1600);
    expect(
      await page
        .locator(".hero-title-line")
        .first()
        .evaluate(
          (el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42,
        ),
    ).toBe(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    const primaryFrame = await page.locator(".hero-photo-frame").boundingBox();
    const secondaryFrame = await page
      .locator(".hero-detail-frame")
      .boundingBox();
    const primaryCaption = await page
      .locator(".hero-photo-caption")
      .boundingBox();
    expect(primaryFrame).not.toBeNull();
    expect(secondaryFrame).not.toBeNull();
    expect(primaryCaption).not.toBeNull();
    if (width === 1440) {
      expect(secondaryFrame!.y + secondaryFrame!.height).toBeLessThan(
        primaryCaption!.y - 12,
      );
    } else {
      const ctaBox = await cta.boundingBox();
      const copyBox = await page.locator(".hero-copy p").boundingBox();
      expect(ctaBox).not.toBeNull();
      expect(copyBox).not.toBeNull();
      expect(ctaBox!.y + ctaBox!.height).toBeLessThan(800);
      expect(ctaBox!.y - (copyBox!.y + copyBox!.height)).toBeLessThan(20);
      const detailCaption = await page
        .locator(".hero-detail figcaption")
        .boundingBox();
      expect(detailCaption!.x).toBeGreaterThan(
        secondaryFrame!.x + secondaryFrame!.width,
      );
    }
    const accessibility = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(accessibility.violations).toEqual([]);
    await page.screenshot({
      path: `artifacts/hero-${width}.png`,
      fullPage: true,
    });
    await cta.focus();
    await expect(cta).toBeFocused();
    expect(
      await cta.evaluate((el) => getComputedStyle(el).outlineStyle),
    ).not.toBe("none");
    await cta.press("Enter");
    await expect(page).toHaveURL(/\/catalogo\/?$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "La colección",
    );
    expect(errors).toEqual([]);
  });
}

test("Movimiento reducido, profundidad desactivada y contenido sin JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await page.goto("/");
  const photo = page.locator(".hero-photo-depth");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const before = await photo.evaluate((el) => getComputedStyle(el).transform);
  await page.mouse.wheel(0, 300);
  await expect
    .poll(() => photo.evaluate((el) => getComputedStyle(el).transform))
    .toBe(before);
  expect(
    await page
      .locator(".hero-stroke path")
      .first()
      .evaluate((el) => getComputedStyle(el).strokeDashoffset),
  ).toBe("0px");
  await context.close();

  const staticContext = await browser.newContext({ javaScriptEnabled: false });
  const staticPage = await staticContext.newPage();
  await staticPage.goto("/");
  await expect(
    staticPage.getByRole("heading", { name: "Alma en movimiento" }),
  ).toBeVisible();
  await expect(
    staticPage
      .locator(".home-hero")
      .getByRole("link", { name: "Explorar colección", exact: true }),
  ).toBeVisible();
  expect(
    await staticPage
      .locator(".hero-title-line")
      .first()
      .evaluate((el) => getComputedStyle(el).opacity),
  ).toBe("1");
  await staticContext.close();
});

test("Profundidad al scroll, regreso y tamaños intermedios", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const photo = page.locator(".hero-photo-depth");
  const before = await photo.evaluate((el) => getComputedStyle(el).transform);
  await page.mouse.wheel(0, 280);
  await expect
    .poll(() => photo.evaluate((el) => getComputedStyle(el).transform))
    .not.toBe(before);
  await page
    .locator(".home-hero")
    .getByRole("link", { name: "Explorar colección", exact: true })
    .click();
  await page.getByRole("link", { name: "FORCÉ — Inicio", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Alma en movimiento" }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.locator(".hero-copy").evaluate((el) => getComputedStyle(el).opacity),
    )
    .toBe("1");
  for (const width of [360, 430, 768, 900, 1100, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    if (width >= 1100) {
      const detailFrame = await page
        .locator(".hero-detail-frame")
        .boundingBox();
      const caption = await page.locator(".hero-photo-caption").boundingBox();
      expect(detailFrame!.y + detailFrame!.height).toBeLessThan(
        caption!.y - 12,
      );
    }
    const title = page.locator(".hero-title-second .hero-title-line");
    expect(
      await title.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
    await page.screenshot({
      path: `artifacts/hero-${width}.png`,
      fullPage: true,
    });
  }
});

test("La entrada revela título, fotografía y trazo de forma finita", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    const samples: { titleY: number; scale: number; stroke: number }[] = [];
    Object.defineProperty(window, "forceMotionSamples", { value: samples });
    function sample() {
      const title = document.querySelector(".hero-title-line");
      const photo = document.querySelector(".hero-photo-entry");
      const path = document.querySelector(".stroke-desktop path");
      if (title && photo && path) {
        samples.push({
          titleY: new DOMMatrixReadOnly(getComputedStyle(title).transform).m42,
          scale: new DOMMatrixReadOnly(getComputedStyle(photo).transform).m11,
          stroke: parseFloat(getComputedStyle(path).strokeDashoffset),
        });
      }
      if (samples.length < 120) requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  await page.goto("/");
  await expect
    .poll(() =>
      page.evaluate(() => Reflect.get(window, "forceMotionSamples").length),
    )
    .toBe(120);
  const samples = await page.evaluate(
    () =>
      Reflect.get(window, "forceMotionSamples") as {
        titleY: number;
        scale: number;
        stroke: number;
      }[],
  );
  expect(samples.some((sample) => sample.titleY > 5)).toBe(true);
  expect(samples.some((sample) => sample.scale > 1.01)).toBe(true);
  expect(samples.some((sample) => sample.stroke > 0.1)).toBe(true);
  expect(samples.at(-1)?.titleY).toBe(0);
  expect(samples.at(-1)?.scale).toBe(1);
  expect(samples.at(-1)?.stroke).toBe(0);
});
