import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const width of [390, 1440]) {
  test(`Product Portraits, variantes y carrito a ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.goto("/");
    const favorites = page.getByRole("region", { name: "Nuestros favoritos" });
    await expect(favorites).toBeAttached();
    expect(
      await favorites.evaluate((el) => el.previousElementSibling?.id),
    ).toBe("explora-tu-estilo");
    await expect(favorites.locator(".product-portrait")).toHaveCount(4);
    await favorites.scrollIntoViewIfNeeded();
    await expect(
      favorites.getByText("$32.00", { exact: false }).first(),
    ).toBeVisible();
    await page.waitForTimeout(700);
    await page.screenshot({ path: `artifacts/favorites-${width}.png` });
    expect(
      (
        await new AxeBuilder({ page })
          .include("#nuestros-favoritos")
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze()
      ).violations,
    ).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    if (width === 390) {
      await favorites
        .getByRole("button", { name: "Siguiente favorito" })
        .click();
      await expect(favorites.getByRole("status")).toHaveText("2 de 3");
      expect(
        await favorites
          .locator(".favorites-rail")
          .evaluate((el) => el.scrollLeft),
      ).toBeGreaterThan(100);
    }
    const add = favorites.getByRole("button", {
      name: "Añadir Martina al carrito",
    });
    await add.click();
    const panel = page.getByRole("dialog", { name: "Elige tu próximo paso" });
    await expect(panel).toBeVisible();
    for (let index = 0; index < 12; index++) {
      await page.keyboard.press("Tab");
      expect(
        await panel.evaluate((el) => el.contains(document.activeElement)),
      ).toBe(true);
    }
    await expect(
      panel.getByRole("button", { name: "Añadir al carrito", exact: true }),
    ).toBeDisabled();
    await panel.getByRole("radio", { name: "Negro", exact: true }).check();
    await expect(
      panel.getByRole("radio", { name: "8", exact: true }),
    ).toBeDisabled();
    await panel.getByRole("radio", { name: "7", exact: true }).check();
    await expect(
      panel.getByRole("radio", { name: "7", exact: true }),
    ).toHaveAccessibleDescription("25 cm");
    await panel
      .getByRole("button", { name: "Añadir al carrito", exact: true })
      .click();
    await expect(panel.getByRole("status")).toContainText(
      "Martina añadida a tu carrito",
    );
    await expect(
      page.getByRole("button", { name: "Carrito, 1 producto" }),
    ).toBeAttached();
    expect(
      (
        await new AxeBuilder({ page })
          .include("#force-quick-add")
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze()
      ).violations,
    ).toEqual([]);
    await page.screenshot({
      path: `artifacts/favorites-quick-add-${width}.png`,
    });
    await panel.getByRole("button", { name: "Añadir otro par" }).click();
    await page.keyboard.press("Escape");
    await expect(panel).not.toBeVisible();
    await expect(add).toBeFocused();
    await page.getByRole("button", { name: "Carrito, 2 productos" }).click();
    const cart = page.getByRole("dialog", { name: "Mi selección" });
    await expect(
      cart.getByRole("link", { name: "Martina", exact: true }),
    ).toBeVisible();
    await expect(
      cart.getByText("Sandalias planas · Negro · Talla 7", { exact: true }),
    ).toBeVisible();
    await expect(cart.getByText("$64.00", { exact: true })).toBeVisible();
    await cart
      .getByRole("button", { name: "Aumentar cantidad de Martina talla 7" })
      .click();
    await page.screenshot({ path: `artifacts/favorites-cart-${width}.png` });
    expect(
      (
        await new AxeBuilder({ page })
          .include("#force-cart")
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze()
      ).violations,
    ).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(cart).not.toBeVisible();
    await page.reload();
    await page.getByRole("button", { name: "Carrito, 3 productos" }).click();
    await cart
      .getByRole("button", { name: "Eliminar Martina talla 7" })
      .click();
    await expect(
      cart.getByText("Tu carrito está vacío.", { exact: false }),
    ).toBeVisible();
    await expect(
      cart.getByRole("heading", { name: "Mi selección" }),
    ).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(cart).not.toBeVisible();
    await favorites
      .getByRole("link", { name: /^Ver Martina\./ })
      .click();
    await expect(page).toHaveURL(/\/producto\/martina\/?$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Martina" }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("Carrusel táctil, teclado y movimiento reducido", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/");
  const rail = page.locator(".favorites-rail");
  await rail.scrollIntoViewIfNeeded();
  const box = await rail.boundingBox();
  const cdp = await context.newCDPSession(page);
  const y = Math.min(650, box!.y + 120);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: 320, y }],
  });
  for (const x of [280, 220, 160, 100, 50])
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y }],
    });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect
    .poll(() => rail.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(100);
  // Let the native swipe's inertia settle before testing an independent
  // keyboard gesture; movement-reduced does not remove native touch inertia.
  let lastScroll = -1;
  let stableSamples = 0;
  await expect
    .poll(
      async () => {
        const current = await rail.evaluate((el) => el.scrollLeft);
        stableSamples =
          Math.abs(current - lastScroll) < 0.5 ? stableSamples + 1 : 0;
        lastScroll = current;
        return stableSamples;
      },
      { intervals: [80] },
    )
    .toBeGreaterThanOrEqual(3);
  await rail.focus();
  await rail.press("Home");
  await expect(page.locator(".favorites-progress")).toHaveText("1 de 3");
  await rail.press("ArrowRight");
  await expect(page.locator(".favorites-progress")).toHaveText("2 de 3");
  for (const width of [360, 430, 768, 1100]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  expect(errors).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(async () => {
      const visibleIndex = await rail.evaluate((element) => {
        const viewport = element.getBoundingClientRect();
        const widths = Array.from(element.children).map((child) => {
          const box = child.getBoundingClientRect();
          return Math.max(
            0,
            Math.min(box.right, viewport.right) -
              Math.max(box.left, viewport.left),
          );
        });
        return widths.indexOf(Math.max(...widths));
      });
      return (
        (await page.locator(".favorites-progress").textContent()) ===
        `${visibleIndex + 1} de 3`
      );
    })
    .toBe(true);
  await context.close();
});
