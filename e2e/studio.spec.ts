import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { dashboardFixture, listFixture } from "./studio-operational-fixtures";
test.setTimeout(60000);

const userId = "9a442e01-884c-45da-9f48-d6bb48440f6c";
const user = {
  id: userId,
  aud: "authenticated",
  role: "authenticated",
  email: "studio@example.com",
  app_metadata: {},
  user_metadata: {},
  created_at: "2026-01-01T00:00:00Z",
};
function session(expired = false) {
  const exp = Math.floor(Date.now() / 1000) + (expired ? -120 : 3600);
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  return {
    access_token: `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: userId, aud: "authenticated", role: "authenticated", exp })}.test`,
    refresh_token: "test-refresh-token",
    expires_in: 3600,
    expires_at: exp,
    token_type: "bearer",
    user,
  };
}
async function mocks(page: Page, status: number | "network" = 200) {
  const calls: string[] = [];
  await page.route("**/auth/v1/**", async (route) => {
    if (route.request().url().includes("logout"))
      return route.fulfill({ status: 204 });
    return route.fulfill({ json: session() });
  });
  await page.route("**/api/v1/admin/**", async (route) => {
    const url = new URL(route.request().url());
    calls.push(url.pathname);
    expect(route.request().headers().authorization).toMatch(/^Bearer /);
    if (status === "network") return route.abort("failed");
    if (status === 200 && url.pathname.endsWith("/dashboard"))
      return route.fulfill({ json: dashboardFixture([]) });
    if (status === 200 && url.pathname.endsWith("/orders"))
      return route.fulfill({ json: listFixture(url.searchParams, []) });
    return route.fulfill({
      status,
      json:
        status === 200
          ? { data: { user_id: userId, is_admin: true, is_demo: true } }
          : { error: { code: "request_failed", message: "Denied" } },
    });
  });
  return calls;
}
async function login(page: Page) {
  await page
    .getByLabel("Correo electrónico", { exact: true })
    .fill("studio@example.com");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("testing-only-password");
  await page
    .getByRole("button", { name: "Entrar al Studio", exact: true })
    .click();
}
for (const width of [390, 768, 1440]) {
  test(`Studio autorizado y responsive ${width}`, async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width, height: 1000 },
      reducedMotion: width === 768 ? "reduce" : "no-preference",
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const calls = await mocks(page);
    await page.goto("/admin/dashboard/");
    await expect(
      page.getByRole("button", { name: "Entrar al Studio" }),
    ).toBeVisible();
    expect(calls).toEqual([]);
    await expect(page.locator(".site-header, .editorial-footer")).toHaveCount(
      0,
    );
    await expect(page.locator(".studio-login-side")).toHaveCSS("opacity", "1");
    await page.screenshot({
      path: `artifacts/studio-login-${width}.png`,
      fullPage: true,
    });
    await page.getByRole("button", { name: "Entrar al Studio" }).click();
    await expect(page.getByText("Escribe un correo válido.")).toBeVisible();
    await expect(
      page.getByLabel("Correo electrónico", { exact: true }),
    ).toBeFocused();
    await login(page);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Cada paso",
    );
    expect(calls[0]).toBe("/api/v1/admin/me");
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Cada paso",
    );
    expect(calls.length).toBeGreaterThanOrEqual(2);
    expect(
      calls.every((path) =>
        [
          "/api/v1/admin/me",
          "/api/v1/admin/dashboard",
          "/api/v1/admin/orders",
        ].includes(path),
      ),
    ).toBe(true);
    await expect(page.locator(".studio-content > div")).toHaveCSS(
      "opacity",
      "1",
    );
    await page.screenshot({
      path: `artifacts/studio-dashboard-${width}.png`,
      fullPage: true,
    });
    await page
      .getByRole("link", { name: "Pedidos", exact: true })
      .filter({ visible: true })
      .click();
    await expect(page).toHaveURL(/admin\/pedidos/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Detrás de",
    );
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Detrás de",
    );
    expect(
      calls.every((path) =>
        [
          "/api/v1/admin/me",
          "/api/v1/admin/dashboard",
          "/api/v1/admin/orders",
        ].includes(path),
      ),
    ).toBe(true);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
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
      path: `artifacts/studio-pedidos-${width}.png`,
      fullPage: true,
    });
    await page.getByRole("button", { name: "Mi cuenta" }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Mi cuenta" })).toBeFocused();
    await page.getByRole("button", { name: "Mi cuenta" }).click();
    await page
      .getByRole("button", { name: "Cerrar sesión", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Entrar al Studio" }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => localStorage.getItem("force-studio-auth")),
    ).toBeNull();
    expect(errors).toEqual([]);
    await context.close();
  });
}
for (const status of [401, 403, "network"] as const) {
  test(`Studio trata ${status} sin contenido privado`, async ({ page }) => {
    const calls = await mocks(page, status);
    await page.goto("/admin/pedidos/");
    await login(page);
    if (status === 401)
      await expect(page.locator('.studio-notice[role="alert"]')).toContainText(
        "Tu sesión venció",
      );
    else if (status === 403)
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "reservado",
      );
    else {
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "conexión",
      );
      await page.unroute("**/api/v1/admin/**");
      await page.route("**/api/v1/admin/me", (route) =>
        route.fulfill({
          json: { data: { user_id: userId, is_admin: true, is_demo: true } },
        }),
      );
      await page.route("**/api/v1/admin/orders?**", (route) =>
        route.fulfill({
          json: listFixture(new URL(route.request().url()).searchParams, []),
        }),
      );
      await page.getByRole("button", { name: "Volver a intentar" }).click();
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "Detrás de",
      );
    }
    expect(calls[0]).toBe("/api/v1/admin/me");
    if (status !== "network")
      await expect(page.locator(".studio-workspace")).toHaveCount(0);
  });
}
test("Credenciales inválidas y renovación de sesión", async ({ page }) => {
  await mocks(page);
  await page.route("**/auth/v1/token?grant_type=password", (route) =>
    route.fulfill({
      status: 400,
      json: { code: "invalid_credentials", msg: "Invalid login credentials" },
    }),
  );
  await page.goto("/admin/");
  await login(page);
  await expect(page.locator('.studio-notice[role="alert"]')).toContainText(
    "Revisa tu correo y contraseña",
  );
  await expect(page.getByLabel("Contraseña", { exact: true })).toHaveValue("");
  await page.evaluate(
    (value) => localStorage.setItem("force-studio-auth", JSON.stringify(value)),
    session(true),
  );
  const renewed = page.waitForRequest((request) =>
    request.url().includes("grant_type=refresh_token"),
  );
  await page.reload();
  await renewed;
  await expect(page).toHaveURL(/admin\/dashboard/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Cada paso",
  );
});
test("La boutique conserva su composición y no inicia Auth", async ({
  page,
}) => {
  const authCalls: string[] = [];
  page.on("request", (request) => {
    if (
      request.url().includes("/auth/v1/") ||
      request.url().includes("/api/v1/admin/")
    )
      authCalls.push(request.url());
  });
  await page.goto("/");
  await expect(page.locator(".home-hero")).toBeVisible();
  await expect(page.locator(".editorial-footer")).toHaveCount(1);
  await expect(page.getByRole("button", { name: /Carrito/ })).toBeVisible();
  expect(authCalls).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
