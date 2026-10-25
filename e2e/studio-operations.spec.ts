import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {
  dashboardFixture,
  fixtureOrders,
  listFixture,
  operationalMocks,
  signInStudio,
} from "./studio-operational-fixtures";
test.setTimeout(60000);
async function chooseFilters(
  page: Page,
  width: number,
  values: { status?: string; payment?: string; sort?: string },
) {
  if (width < 1100)
    await page.getByRole("button", { name: /Filtros y orden/ }).click();
  const scope =
    width < 1100
      ? page.locator(".studio-sheet")
      : page.locator(".studio-desktop-filters");
  if (values.status !== undefined)
    await scope
      .getByLabel("Estado comercial", { exact: true })
      .selectOption(values.status);
  if (values.payment !== undefined)
    await scope
      .getByLabel("Estado de pago DEMO", { exact: true })
      .selectOption(values.payment);
  if (values.sort !== undefined)
    await scope
      .getByLabel("Ordenar solicitudes", { exact: true })
      .selectOption(values.sort);
  if (width < 1100) {
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: /Filtros y orden/ }),
    ).toBeFocused();
  }
}
for (const width of [390, 768, 1440])
  test(`Operaciones completas ${width}`, async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width, height: 950 },
      reducedMotion: width === 768 ? "reduce" : "no-preference",
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const calls = await operationalMocks(page);
    await page.goto("/admin/dashboard/");
    await expect(
      page.getByRole("button", { name: "Entrar al Studio" }),
    ).toBeVisible();
    expect(calls).toHaveLength(0);
    await page
      .getByLabel("Correo electrónico", { exact: true })
      .fill("studio@example.com");
    await page
      .getByLabel("Contraseña", { exact: true })
      .fill("testing-only-password");
    await page
      .getByRole("button", { name: "Entrar al Studio", exact: true })
      .click();
    await expect(page.locator(".studio-metric strong")).toHaveText([
      "29",
      "5",
      "10",
      "5",
      "5",
    ]);
    await expect(
      page.locator(".studio-demonstrative-summary > strong"),
    ).toContainText("1,899.50");
    await expect(page.locator(".studio-distribution li")).toHaveCount(6);
    expect(calls[0].pathname).toBe("/api/v1/admin/me");
    await expect(page.locator(".studio-content > div")).toHaveCSS(
      "opacity",
      "1",
    );
    if (width !== 768)
      expect(
        (await new AxeBuilder({ page }).include(".force-studio").analyze())
          .violations,
      ).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `artifacts/studio-10b2-dashboard-${width}.png`,
      fullPage: true,
    });
    await page.getByRole("link", { name: "Ver todos los pedidos" }).click();
    await expect(page.locator(".studio-results-heading h2")).toHaveText(
      "29 solicitudes registradas",
    );
    const view =
      width >= 1100
        ? page.locator(".studio-orders-table tbody tr")
        : page.locator(".studio-order-card");
    await expect(view).toHaveCount(12);
    await page.getByRole("button", { name: "Siguiente →" }).click();
    await expect(page.locator(".studio-pagination > span")).toContainText(
      "Página 2 de 3",
    );
    expect(new URL(page.url()).searchParams.get("page")).toBe("2");
    await page.reload();
    await expect(page.locator(".studio-pagination > span")).toContainText(
      "Página 2 de 3",
    );
    await chooseFilters(page, width, {
      status: "new",
      payment: "unverified",
      sort: "subtotal",
    });
    await expect(page.locator(".studio-results-heading h2")).toHaveText(
      "5 solicitudes encontradas",
    );
    await expect(view.first()).toContainText("DEMO-TEST-001");
    const params = new URL(page.url()).searchParams;
    expect(params.get("status")).toBe("new");
    expect(params.get("payment_status")).toBe("unverified");
    expect(params.get("page")).toBeNull();
    expect(params.get("sort")).toBe("subtotal");
    await expect(page.locator(".studio-content > div")).toHaveCSS(
      "opacity",
      "1",
    );
    if (width !== 768)
      expect(
        (await new AxeBuilder({ page }).include(".force-studio").analyze())
          .violations,
      ).toEqual([]);
    await page.screenshot({
      path: `artifacts/studio-10b2-orders-${width}.png`,
      fullPage: true,
    });
    if (width === 390) {
      await page.getByRole("button", { name: /Filtros y orden/ }).click();
      expect(
        (
          await new AxeBuilder({ page })
            .include("#studio-filter-dialog")
            .analyze()
        ).violations,
      ).toEqual([]);
      await page.screenshot({
        path: "artifacts/studio-10b2-filter-sheet.png",
        fullPage: true,
      });
      await page
        .getByRole("button", { name: "Ver resultados", exact: true })
        .click();
    }
    await page
      .getByRole("button", { name: "Quitar filtro Nuevo", exact: true })
      .click();
    await expect(page.locator(".studio-results-heading h2")).toHaveText(
      "10 solicitudes encontradas",
    );
    await page
      .getByRole("button", { name: "Limpiar todo", exact: true })
      .click();
    await expect(page.locator(".studio-results-heading h2")).toHaveText(
      "29 solicitudes registradas",
    );
    await page
      .getByLabel("Buscar por referencia", { exact: true })
      .fill("DEMO-TEST-029");
    await expect(page.locator(".studio-results-heading h2")).toHaveText(
      "1 solicitud encontrada",
    );
    await expect(view).toHaveCount(1);
    await expect(view.first()).toContainText("Cliente de prueba 29");
    await page
      .getByLabel("Buscar por referencia", { exact: true })
      .fill("DEMO-NOT-FOUND");
    await expect(
      page.getByRole("heading", { name: /Busquemos desde/ }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Limpiar búsqueda y filtros" })
      .click();
    await expect(page.locator(".studio-results-heading h2")).toHaveText(
      "29 solicitudes registradas",
    );
    await page.getByRole("button", { name: "Mi cuenta" }).click();
    await page
      .getByRole("button", { name: "Cerrar sesión", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Entrar al Studio" }),
    ).toBeVisible();
    await expect(page.locator(".studio-order-reference")).toHaveCount(0);
    expect(
      await page.evaluate(() =>
        JSON.stringify({ ...localStorage, ...sessionStorage }),
      ),
    ).not.toContain("Cliente de prueba");
    expect(errors).toEqual([]);
    await context.close();
  });

test("Cero solicitudes y actualización manual sin datos inventados", async ({
  page,
}) => {
  const calls = await operationalMocks(page, []);
  await signInStudio(page);
  await expect(page.locator(".studio-metric strong")).toHaveText([
    "0",
    "0",
    "0",
    "0",
    "0",
  ]);
  await expect(
    page.getByRole("heading", { name: /Todo empieza/ }),
  ).toBeVisible();
  await page.route("**/api/v1/admin/dashboard", (route) =>
    route.fulfill({ json: dashboardFixture() }),
  );
  await page.getByRole("button", { name: "Actualizar", exact: true }).click();
  await expect(page.locator(".studio-metric strong")).toHaveText([
    "29",
    "5",
    "10",
    "5",
    "5",
  ]);
  await page.getByRole("link", { name: "Ver todos los pedidos" }).click();
  await expect(page.locator(".studio-results-heading h2")).toHaveText(
    "0 solicitudes registradas",
  );
  await expect(
    page.getByRole("button", { name: "Siguiente →" }),
  ).toBeDisabled();
  expect(calls.filter((url) => url.pathname.endsWith("/orders"))).toHaveLength(
    3,
  ); // Initial recent, explicit refresh, center.
});

for (const failure of [401, 403, 500, "network"] as const)
  test(`Error operativo ${failure}`, async ({ page }) => {
    await operationalMocks(page);
    await signInStudio(page, "/admin/pedidos/");
    await expect(page.locator(".studio-results-heading h2")).toHaveText(
      "29 solicitudes registradas",
    );
    await page.route("**/api/v1/admin/orders?**", (route) =>
      failure === "network"
        ? route.abort("failed")
        : route.fulfill({
            status: failure,
            json: { error: { code: "request_failed", message: "Error" } },
          }),
    );
    await page.getByRole("button", { name: "Actualizar", exact: true }).click();
    if (failure === 401)
      await expect(page.locator('.studio-notice[role="alert"]')).toContainText(
        "Tu sesión venció",
      );
    else if (failure === 403)
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "reservado",
      );
    else {
      await expect(page.locator('.studio-notice[role="alert"]')).toContainText(
        failure === 500 ? "El servicio no pudo" : "No pudimos conectar",
      );
      await page.unroute("**/api/v1/admin/orders?**");
      await page
        .getByRole("button", { name: "Volver a intentar", exact: true })
        .click();
      await expect(page.locator(".studio-results-heading h2")).toHaveText(
        "29 solicitudes registradas",
      );
    }
    if (failure === 401 || failure === 403)
      await expect(page.locator(".studio-order-reference")).toHaveCount(0);
  });

test("Respuestas atrasadas, URL, búsquedas inválidas y regreso del navegador", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 950 });
  await operationalMocks(page);
  await signInStudio(page, "/admin/pedidos/");
  await expect(page.locator(".studio-results-heading h2")).toHaveText(
    "29 solicitudes registradas",
  );
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/v1/admin/orders?**", async (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get("status") === "new") await gate;
    await route
      .fulfill({ json: listFixture(url.searchParams) })
      .catch(() => undefined);
  });
  const slow = page.waitForRequest((request) =>
    request.url().includes("status=new"),
  );
  await page.locator("#desktop-status").selectOption("new");
  await slow;
  await page.locator("#desktop-status").selectOption("delivered");
  await expect(page.locator(".studio-results-heading h2")).toHaveText(
    "5 solicitudes encontradas",
  );
  release();
  await expect(
    page.locator(".studio-orders-table tbody tr .studio-status"),
  ).toHaveText(Array(5).fill("Entregado"));
  expect(new URL(page.url()).searchParams.get("status")).toBe("delivered");
  await page.getByLabel("Buscar por referencia").fill("%INVALID");
  await expect(page.getByText("Utiliza DEMO-", { exact: false })).toBeVisible();
  expect(new URL(page.url()).searchParams.get("reference")).toBeNull();
  await page.getByLabel("Buscar por referencia").fill("");
  await page.goBack();
  await expect(page.locator("#desktop-status")).toHaveValue("new");
  await expect(page.locator(".studio-results-heading h2")).toHaveText(
    "5 solicitudes encontradas",
  );
  await page.goto("/admin/pedidos/?status=unknown&sort=email");
  await expect(page.locator('.studio-notice[role="alert"]')).toContainText(
    "URL contiene filtros no válidos",
  );
  await page.getByRole("button", { name: "Restablecer filtros" }).click();
  await expect(page.locator(".studio-results-heading h2")).toHaveText(
    "29 solicitudes registradas",
  );
  expect(fixtureOrders).toHaveLength(29);
});

test("Limpiar filtros cancela la búsqueda pendiente y el dashboard recupera errores", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 950 });
  await operationalMocks(page);
  await page.route("**/api/v1/admin/dashboard", (route) =>
    route.fulfill({ status: 500, json: { error: { code: "server_error" } } }),
  );
  await signInStudio(page);
  await expect(page.locator('.studio-notice[role="alert"]')).toContainText(
    "El servicio no pudo",
  );
  await page.unroute("**/api/v1/admin/dashboard");
  await page
    .getByRole("button", { name: "Volver a intentar", exact: true })
    .click();
  await expect(page.locator(".studio-metric strong")).toHaveText([
    "29",
    "5",
    "10",
    "5",
    "5",
  ]);
  await page.screenshot({
    path: "artifacts/studio-10b2-dashboard-1440.png",
    fullPage: true,
  });
  await page.getByRole("link", { name: "Ver todos los pedidos" }).click();
  await page.locator("#desktop-status").selectOption("new");
  await expect(page.locator(".studio-results-heading h2")).toHaveText(
    "5 solicitudes encontradas",
  );
  await page.clock.install();
  await page.getByLabel("Buscar por referencia").fill("DEMO-TEST-029");
  await page.getByRole("button", { name: "Limpiar todo", exact: true }).click();
  await page.clock.fastForward(1000);
  await expect(page.getByLabel("Buscar por referencia")).toHaveValue("");
  expect(new URL(page.url()).searchParams.get("reference")).toBeNull();
  await expect(page.locator(".studio-results-heading h2")).toHaveText(
    "29 solicitudes registradas",
  );
  await page.clock.resume();
  await page.screenshot({
    path: "artifacts/studio-10b2-orders-1440.png",
    fullPage: true,
  });
});
