import { test, expect } from "@playwright/test";
import { setupCustomer, session, orderId } from "./customer-fixtures";

for (const origin of ["/", "/catalogo/?color=dorado#contenido", "/producto/martina/", "/pedido/"]) {
  test(`login returns to ${origin} instead of an old address destination`, async ({ context, page }) => {
    await setupCustomer(context, { authenticated: false });
    await context.addInitScript(() => sessionStorage.setItem("force-auth-return", "/cuenta/direcciones/"));
    await page.route("**/auth/v1/token**", route => route.fulfill({ json: session() }));
    await page.goto(origin);
    await page.getByRole("button", { name: "Abrir menú", exact: true }).click();
    await page.getByRole("link", { name: "Ingresar / Crear mi cuenta", exact: true }).click();
    await expect(page).toHaveURL(url => url.searchParams.get("next") === origin);
    // Prove that the client form is interactive before filling SSR inputs.
    await page.getByRole("button", { name: "Mostrar contraseña", exact: true }).click();
    await expect(page.getByRole("button", { name: "Ocultar contraseña", exact: true })).toHaveAttribute("aria-pressed", "true");
    await page.getByLabel("Correo electrónico", { exact: true }).fill("customer@example.test");
    await page.getByLabel("Contraseña", { exact: true }).fill("fixture-password-only");
    await expect(page.getByLabel("Correo electrónico", { exact: true })).toHaveValue("customer@example.test");
    await expect(page.getByLabel("Contraseña", { exact: true })).toHaveValue("fixture-password-only");
    await page.getByRole("button", { name: "Ingresar a mi cuenta", exact: true }).click();
    await expect(page).toHaveURL(url => `${url.pathname}${url.search}${url.hash}` === origin);
    expect(await page.evaluate(() => sessionStorage.getItem("force-auth-return"))).toBeNull();
  });
}
test("direct login ignores abandoned storage and signup keeps explicit next", async ({ context, page }) => {
  await setupCustomer(context, { authenticated: false });
  await context.addInitScript(() => sessionStorage.setItem("force-auth-return", "/cuenta/direcciones/"));
  await page.goto("/cuenta/ingresar/");
  await expect(page.getByRole("link", { name: "Crear mi cuenta", exact: true })).toHaveAttribute("href", "/cuenta/registro/?next=%2Fcuenta%2F");
  await page.goto("/cuenta/ingresar/?next=%2Fproducto%2Fmartina%2F");
  await page.getByRole("link", { name: "Crear mi cuenta", exact: true }).click();
  await expect(page.getByRole("link", { name: "Ingresar", exact: true })).toHaveAttribute("href", "/cuenta/ingresar/?next=%2Fproducto%2Fmartina%2F");
});
test("confirmed checkout opens its history detail and closes within history", async ({ context, page }) => {
  const { sent } = await setupCustomer(context);
  await page.goto("/pedido/");
  await page.getByRole("radio").check();
  await page.getByRole("button", { name: "Revisar mi solicitud" }).click();
  await page.getByRole("button", { name: "Aceptar", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/cuenta/pedidos/\\?id=${orderId}$`));
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("DEMO-FIXTURE-ONLY", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/cuenta\/pedidos\/$/);
  await expect(dialog).toHaveCount(0);
  expect(sent).toHaveLength(1);
});
test("same-tab email confirmation consumes its return context", async ({ context, page }) => {
  await setupCustomer(context, { authenticated: false });
  await context.addInitScript(() => sessionStorage.setItem("force-auth-return", "/producto/martina/"));
  await page.route("**/auth/v1/verify", route => route.fulfill({ json: session() }));
  await page.goto("/cuenta/callback/?token_hash=fixture-only&type=signup");
  const continueLink = page.getByRole("link", { name: "Continuar", exact: true });
  await expect(continueLink).toHaveAttribute("href", "/producto/martina/");
  expect(await page.evaluate(() => sessionStorage.getItem("force-auth-return"))).toBeNull();
});
test("receipt storage warning preserves the confirmed order without automatic navigation", async ({ context, page }) => {
  const { sent } = await setupCustomer(context);
  await context.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith("force-checkout-receipt:")) throw new DOMException("Fixture storage failure", "QuotaExceededError");
      return original.call(this, key, value);
    };
  });
  await page.goto("/pedido/");
  await page.getByRole("radio").check();
  await page.getByRole("button", { name: "Revisar mi solicitud" }).click();
  await page.getByRole("button", { name: "Aceptar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Tu solicitud fue registrada", exact: true })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("No pudimos guardar el acceso local");
  await expect(page).toHaveURL(/\/pedido\/$/);
  await expect(page.getByRole("link", { name: "Ver mi solicitud", exact: true })).toHaveAttribute("href", `/cuenta/pedidos/?id=${orderId}`);
  expect(sent).toHaveLength(1);
});
