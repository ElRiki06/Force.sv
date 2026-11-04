import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { atelierMocks } from "./atelier-admin-fixtures";
import { signInStudio } from "./studio-operational-fixtures";
test.setTimeout(60000);
const id = "00000000-0000-4000-8000-000000000001";
const contextPath = "/admin/pedidos/?status=new&sort=created_at";
const openFirst = (page: Page) =>
  page
    .getByRole("link", { name: "Abrir pedido DEMO-TEST-001", exact: true })
    .filter({ visible: true })
    .click();
const panel = (page: Page) => page.locator(".atelier-dialog");

test("Subtotal visible en el encabezado responsive", async ({ browser }) => {
  for (const width of [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 950 }, reducedMotion: "reduce" });
    const page = await context.newPage(); await atelierMocks(page);
    await signInStudio(page, `/admin/pedidos/?pedido=${id}`);
    await expect(panel(page).locator(".atelier-order-header .atelier-header-subtotal strong")).toHaveText("$20.00");
    await expect(panel(page).locator(".atelier-workspace")).toHaveCSS("opacity", "1");
    expect(await panel(page).evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await page.screenshot({ path: `artifacts/order-atelier-${width}.png` });
    await context.close();
  }
});

for (const width of [390, 768, 1440])
  test(`Order Atelier recorrido ${width}`, async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width, height: 950 },
      reducedMotion: width === 768 ? "reduce" : "no-preference",
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const backend = await atelierMocks(page);
    await signInStudio(page, contextPath);
    await expect(page.locator(".studio-results-heading h2")).toHaveText(
      "5 solicitudes encontradas",
    );
    const listReads = backend.reads.filter((url) =>
      url.pathname.endsWith("/orders"),
    ).length;
    await openFirst(page);
    await expect(
      panel(page).getByRole("heading", { name: "Martina", exact: true }),
    ).toBeVisible();
    expect(
      backend.reads.filter((url) => url.pathname.endsWith("/orders")).length,
    ).toBe(listReads);
    await expect(panel(page).getByText("Taupe", { exact: true })).toBeVisible();
    await expect(
      panel(page).getByText("San Salvador Centro", { exact: true }),
    ).toBeVisible();
    await expect(
      panel(page).getByText("Sin indicaciones adicionales", { exact: true }),
    ).toBeVisible();
    await expect(panel(page).locator(".atelier-summary strong")).toHaveText(
      "$20.00",
    );
    await panel(page)
      .getByRole("button", { name: "Copiar referencia", exact: true })
      .click();
    await expect(
      panel(page).locator(".atelier-copy").first().getByRole("status"),
    ).toContainText("referencia copiada");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "DEMO-TEST-001",
    );
    await expect(
      panel(page).getByRole("button", {
        name: "Marcar como enviado",
        exact: true,
      }),
    ).toHaveCount(0);
    await expect(panel(page).locator(".atelier-workspace")).toHaveCSS(
      "opacity",
      "1",
    );
    expect(
      (await new AxeBuilder({ page }).include(".atelier-dialog").analyze())
        .violations,
    ).toEqual([]);
    expect(
      await panel(page).evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
    ).toBe(true);
    await page.screenshot({ path: `artifacts/order-atelier-${width}.png` });
    await page.keyboard.press("Escape");
    await expect(panel(page)).toHaveCount(0);
    expect(new URL(page.url()).searchParams.get("status")).toBe("new");
    await expect(
      page
        .getByRole("link", { name: "Abrir pedido DEMO-TEST-001", exact: true })
        .filter({ visible: true }),
    ).toBeFocused();
    await openFirst(page);
    await page.goBack();
    await expect(panel(page)).toHaveCount(0);
    await page.goForward();
    await expect(
      panel(page).getByRole("heading", { name: "Martina", exact: true }),
    ).toBeVisible();
    await page.reload();
    await expect(
      panel(page).getByRole("heading", { name: "Martina", exact: true }),
    ).toBeVisible();
    // Payment changes remain independent, with exact one-field bodies.
    await panel(page)
      .getByRole("button", {
        name: "Marcar pendiente de verificación",
        exact: true,
      })
      .click();
    await panel(page)
      .getByRole("button", { name: "Confirmar cambio", exact: true })
      .click();
    await expect(
      panel(page).getByRole("button", {
        name: "Marcar como verificado",
        exact: true,
      }),
    ).toBeVisible();
    await panel(page)
      .getByRole("button", { name: "Marcar como verificado", exact: true })
      .click();
    await expect(
      panel(page).getByText("Confirma que el comprobante bancario o el acuerdo de pago ha sido revisado con el cliente. Esta acción no admite retrocesos.", {
        exact: false,
      }),
    ).toBeVisible();
    await panel(page)
      .getByRole("button", { name: "Confirmar cambio", exact: true })
      .click();
    await expect(
      panel(page).getByText("La verificación del pago es definitiva y habilita el despacho.", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      panel(page).locator(".atelier-progress .studio-status"),
    ).toHaveCount(0);
    await panel(page)
      .getByRole("button", { name: "Marcar como contactado", exact: true })
      .click();
    await panel(page)
      .getByRole("button", { name: "Volver al pedido", exact: true })
      .click();
    expect(backend.writes).toHaveLength(2);
    await panel(page)
      .getByRole("button", { name: "Marcar como contactado", exact: true })
      .click();
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    backend.hold(gate);
    await panel(page)
      .getByRole("button", { name: "Confirmar cambio", exact: true })
      .click();
    await expect(
      panel(page).getByRole("button", {
        name: "Guardando cambio…",
        exact: true,
      }),
    ).toBeDisabled();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    await page.goBack();
    await expect(panel(page)).toBeVisible();
    expect(new URL(page.url()).searchParams.get("pedido")).toBe(id);
    release();
    backend.hold(null);
    await expect(
      panel(page).getByRole("button", {
        name: "Marcar como confirmado",
        exact: true,
      }),
    ).toBeVisible();
    expect(backend.writes).toHaveLength(3);
    expect(backend.orders[0].status).toBe("contacted");
    await panel(page)
      .getByRole("button", { name: "Cerrar detalle", exact: true })
      .click();
    await expect(page.locator(".studio-results-heading h2")).toHaveText(
      "4 solicitudes encontradas",
    );
    await page
      .getByRole("link", { name: "Vista general", exact: true })
      .filter({ visible: true })
      .click();
    await expect(page.locator(".studio-metric strong")).toHaveText([
      "29",
      "4",
      "10",
      "5",
      "5",
    ]);
    await page.getByRole("button", { name: "Mi cuenta" }).click();
    await page
      .getByRole("button", { name: "Cerrar sesión", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Entrar al Studio" }),
    ).toBeVisible();
    expect(
      await page.evaluate(() =>
        JSON.stringify({ ...localStorage, ...sessionStorage }),
      ),
    ).not.toContain("Cliente de prueba");
    expect(errors).toEqual([]);
    await context.close();
  });

test("ID inválido e inexistente", async ({ page }) => {
  const backend = await atelierMocks(page);
  await signInStudio(page, "/admin/pedidos/?pedido=invalid&page=2");
  await expect(panel(page).getByRole("alert")).toContainText(
    "identificador del pedido no es válido",
  );
  expect(backend.reads.some((url) => url.pathname.endsWith("/invalid"))).toBe(
    false,
  );
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  expect(new URL(page.url()).searchParams.get("page")).toBe("2");
  await page.goto(
    "/admin/pedidos/?pedido=00000000-0000-4000-8000-999999999999",
  );
  await expect(panel(page).getByRole("alert")).toContainText(
    "No encontramos esta solicitud",
  );
  await panel(page).getByRole("button", { name: "Cerrar detalle" }).click();
  await page.goto(`/admin/pedidos/?pedido=${id}`);
  await expect(
    panel(page).getByRole("heading", { name: "Martina", exact: true }),
  ).toBeVisible();
  await panel(page).getByRole("button", { name: "Cerrar detalle" }).click();
});

test("Cambio de pedido descarta lecturas anteriores y la eliminación de una coincidencia corrige la página", async ({
  page,
}) => {
  const backend = await atelierMocks(page);
  backend.orders.forEach((order, index) => {
    order.status = index < 13 ? "new" : "cancelled";
  });
  await signInStudio(page, "/admin/pedidos/?status=new&page=2");
  await expect(page.locator(".studio-pagination > span")).toContainText(
    "Página 2 de 2",
  );
  await openFirst(page);
  await panel(page)
    .getByRole("button", { name: "Marcar como contactado", exact: true })
    .click();
  await panel(page)
    .getByRole("button", { name: "Confirmar cambio", exact: true })
    .click();
  await expect(
    panel(page).getByRole("button", {
      name: "Marcar como confirmado",
      exact: true,
    }),
  ).toBeVisible();
  await panel(page).getByRole("button", { name: "Cerrar detalle" }).click();
  await expect(page.locator(".studio-pagination > span")).toContainText(
    "Página 1 de 1",
  );
  expect(new URL(page.url()).searchParams.get("status")).toBe("new");
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(`**/api/v1/admin/orders/${id}`, async (route) => {
    await gate;
    await route
      .fulfill({ json: { data: backend.orders[0] } })
      .catch(() => undefined);
  });
  await page.goto(`/admin/pedidos/?pedido=${id}`);
  await expect(
    panel(page).getByRole("status", { name: "Consultando solicitudes…" }),
  ).toBeVisible();
  await page.evaluate(() => {
    const params = new URLSearchParams(location.search);
    params.set("pedido", "00000000-0000-4000-8000-000000000002");
    history.replaceState(null, "", `/admin/pedidos/?${params}`);
  });
  await expect(
    panel(page).getByText("Cliente de prueba 2", { exact: true }),
  ).toBeVisible();
  release();
  await expect(
    panel(page).getByText("Cliente de prueba 1", { exact: true }),
  ).toHaveCount(0);
  await expect(
    panel(page).getByRole("heading", { name: "DEMO-TEST-002", exact: true }),
  ).toBeVisible();
});

for (const failure of [409, 422, 500, "network"] as const)
  test(`Actualización maneja ${failure}`, async ({ page }) => {
    const backend = await atelierMocks(page);
    await signInStudio(page, `/admin/pedidos/?pedido=${id}`);
    await panel(page)
      .getByRole("button", { name: "Marcar como contactado", exact: true })
      .click();
    if (failure === 409) backend.orders[0].status = "confirmed";
    backend.fail(failure);
    await panel(page)
      .getByRole("button", { name: "Confirmar cambio", exact: true })
      .click();
    if (failure === 409) {
      await expect(
        panel(page).getByRole("status").filter({ hasText: "El pedido cambió" }),
      ).toBeVisible();
      await expect(
        panel(page).getByRole("button", {
          name: "Marcar como enviado",
          exact: true,
        }),
      ).toBeVisible();
      await expect(
        panel(page).getByRole("button", {
          name: "Marcar como contactado",
          exact: true,
        }),
      ).toHaveCount(0);
    } else {
      await expect(panel(page).getByRole("alert")).toContainText(
        failure === 422 ? "Laravel rechazó" : "No recibimos confirmación",
      );
      await expect(
        panel(page).getByRole("button", {
          name: "Marcar como contactado",
          exact: true,
        }),
      ).toBeVisible();
    }
    expect(backend.writes).toHaveLength(1);
  });

test("Cancelación, entrega definitiva y conservación de la página del listado", async ({
  page,
}) => {
  const backend = await atelierMocks(page);
  await signInStudio(page, "/admin/pedidos/?page=2");
  const trigger = page
    .getByRole("link", { name: "Abrir pedido DEMO-TEST-017", exact: true })
    .filter({ visible: true });
  await trigger.click();
  await expect(
    panel(page).getByRole("heading", { name: "Martina", exact: true }),
  ).toBeVisible();
  await panel(page)
    .getByRole("button", { name: "Cerrar detalle", exact: true })
    .click();
  await expect(panel(page)).toHaveCount(0);
  expect(new URL(page.url()).searchParams.get("page")).toBe("2");
  await expect(trigger).toBeFocused();
  await page.goto(`/admin/pedidos/?pedido=${id}`);
  await panel(page)
    .getByRole("button", { name: "Cancelar solicitud", exact: true })
    .click();
  await expect(
    panel(page)
      .getByRole("status")
      .filter({ hasText: "cancelación es definitiva" }),
  ).toBeVisible();
  await panel(page)
    .getByRole("button", { name: "Confirmar cambio", exact: true })
    .click();
  await expect(
    panel(page).getByText("Solicitud cancelada.", { exact: false }),
  ).toBeVisible();
  await expect(
    panel(page).getByRole("button", {
      name: "Marcar como contactado",
      exact: true,
    }),
  ).toHaveCount(0);
  await page.goto(
    "/admin/pedidos/?pedido=00000000-0000-4000-8000-000000000004",
  );
  await panel(page)
    .getByRole("button", { name: "Marcar como entregado", exact: true })
    .click();
  await expect(
    panel(page).getByRole("status").filter({ hasText: "entrega cierra" }),
  ).toBeVisible();
  await panel(page)
    .getByRole("button", { name: "Confirmar cambio", exact: true })
    .click();
  await expect(
    panel(page).getByText("El estado comercial es definitivo.", {
      exact: false,
    }),
  ).toBeVisible();
  await expect(
    panel(page).getByRole("button", {
      name: "Cancelar solicitud",
      exact: true,
    }),
  ).toHaveCount(0);
  expect(backend.writes).toHaveLength(2);
});

for (const status of [401, 403])
  test(`Detalle retira datos con ${status}`, async ({ page }) => {
    await atelierMocks(page);
    await signInStudio(page, `/admin/pedidos/?pedido=${id}`);
    await expect(
      panel(page).getByRole("heading", { name: "Martina", exact: true }),
    ).toBeVisible();
    await page.route("**/api/v1/admin/orders/*", (route) =>
      route.fulfill({ status, json: { error: { code: "request_failed" } } }),
    );
    await panel(page)
      .getByRole("button", { name: "Actualizar pedido ↻" })
      .click();
    if (status === 401)
      await expect(page.locator('.studio-notice[role="alert"]')).toContainText(
        "Tu sesión venció",
      );
    else
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "reservado",
      );
    await expect(panel(page)).toHaveCount(0);
    await expect(
      page.getByText("Cliente de prueba 1", { exact: true }),
    ).toHaveCount(0);
  });
