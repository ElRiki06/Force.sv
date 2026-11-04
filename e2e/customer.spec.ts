import {test,expect} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {setupCustomer,addressId,session} from "./customer-fixtures";

test.setTimeout(60000);
for(const width of [390,768,1440])test(`cuenta y checkout editorial ${width}`,async({browser})=>{
  const context=await browser.newContext({viewport:{width,height:950},reducedMotion:"reduce"});const {sent}=await setupCustomer(context);const page=await context.newPage();const errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto("/pedido/");await page.getByRole("radio").check();await page.getByRole("button",{name:"Revisar mi solicitud"}).click();
  expect((await new AxeBuilder({page}).include("main").analyze()).violations).toEqual([]);
  await page.screenshot({path:`artifacts/customer-checkout-${width}.png`,fullPage:true});
  await page.getByRole("button",{name:"Aceptar",exact:true}).click();await expect(page).toHaveURL(/cuenta\/pedidos\/\?id=/);await expect(page.getByRole("dialog").getByText("DEMO-FIXTURE-ONLY",{exact:true})).toBeVisible();
  expect(Object.keys(sent[0]).sort()).toEqual(["address_id","idempotency_key","items"]);expect(sent[0].address_id).toBe(addressId);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("force-cart")!).state.items)).toEqual([]);
  await page.reload();await expect(page.getByRole("dialog").getByText("DEMO-FIXTURE-ONLY",{exact:true})).toBeVisible();
  await page.goto("/cuenta/");await expect(page.getByLabel("Nombre completo")).toHaveValue("Valeria Ejemplo");await page.screenshot({path:`artifacts/customer-account-${width}.png`,fullPage:true});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);await context.close();
});
test("visitante conserva bolsa al ingresar y vuelve al checkout",async({context,page})=>{
  await setupCustomer(context,{authenticated:false});await page.goto("/pedido/");await page.getByRole("link",{name:"Ingresar a mi cuenta",exact:true}).click();await page.getByLabel("Correo electrónico",{exact:true}).fill("customer@example.test");await page.getByLabel("Contraseña",{exact:true}).fill("fixture-password-only");await page.getByRole("button",{name:"Ingresar a mi cuenta",exact:true}).click();await expect(page).toHaveURL(/\/pedido\/$/);await expect(page.getByRole("radio")).toBeVisible();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("force-cart")!).state.items.length)).toBe(1);
});
test("registro pendiente, validación y reenvío controlado",async({context,page})=>{
  await setupCustomer(context,{authenticated:false});await page.goto("/cuenta/registro/?next=%2Fpedido%2F");await page.getByRole("button",{name:"Crear mi cuenta",exact:true}).click();await expect(page.getByLabel("Nombre completo")).toBeFocused();await page.getByLabel("Nombre completo").fill("Valeria Ejemplo");await page.getByLabel("Correo electrónico",{exact:true}).fill("customer@example.test");await page.getByLabel("Contraseña",{exact:true}).fill("fixture-password-only");await page.getByLabel("Confirmar contraseña",{exact:true}).fill("different");await page.getByRole("button",{name:"Crear mi cuenta",exact:true}).click();await expect(page.getByText("Las contraseñas no coinciden.")).toBeVisible();await page.getByLabel("Confirmar contraseña",{exact:true}).fill("fixture-password-only");await page.getByRole("button",{name:"Crear mi cuenta",exact:true}).click();await expect(page).toHaveURL(/verificar-correo/);await page.getByLabel("Correo electrónico",{exact:true}).fill("customer@example.test");await page.getByRole("button",{name:"Solicitar otro correo"}).click();await expect(page.getByText("Si la cuenta puede recibir",{exact:false})).toBeVisible();await page.getByRole("button",{name:"Solicitar otro correo"}).click();await expect(page.locator("main").getByRole("alert")).toContainText("Demasiados intentos");
});
test("perfil ausente se recupera sin perder la bolsa",async({context,page})=>{
  await setupCustomer(context,{missingProfile:true});await page.goto("/pedido/");await page.getByLabel("Nombre completo").fill("Valeria Ejemplo");await page.getByLabel("Teléfono de contacto",{exact:false}).fill("+50370000000");await page.getByRole("button",{name:"Guardar mi perfil"}).click();await expect(page.getByRole("radio")).toBeVisible();
});
for(const status of [401,403,409,422,429,500,599])test(`fallo ${status}: conserva intento y bolsa, replay con misma clave`,async({context,page})=>{
  const {sent}=await setupCustomer(context,{orderFailure:status});await page.goto("/pedido/");await page.getByRole("radio").check();await page.getByRole("button",{name:"Revisar mi solicitud"}).click();await page.getByRole("button",{name:"Aceptar",exact:true}).click();if(status>=500){await expect(page).toHaveURL(/cuenta\/pedidos\/\?id=/);expect(sent).toHaveLength(2);expect(sent[1]).toEqual(sent[0]);return;}await expect(page.locator("main").getByRole("alert")).toBeVisible();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("force-cart")!).state.items.length)).toBe(1);await page.reload();await page.getByRole("button",{name:"Comprobar mi solicitud"}).click();await expect(page).toHaveURL(/cuenta\/pedidos\/\?id=/);expect(sent).toHaveLength(2);expect(sent[1]).toEqual(sent[0]);
});
test("direcciones: editar, predeterminada, eliminar y crear",async({context,page})=>{
  await setupCustomer(context);await page.goto("/cuenta/direcciones/");await page.getByRole("button",{name:"Editar Casa"}).click();await page.getByLabel("Nombre de la dirección").fill("Trabajo");await page.getByRole("button",{name:"Guardar dirección",exact:true}).click();await page.getByRole("button",{name:"Actualizar esta dirección",exact:true}).click();await expect(page.getByRole("heading",{name:"Trabajo",exact:true})).toBeVisible();page.once("dialog",d=>d.accept());await page.getByRole("button",{name:"Eliminar Trabajo"}).click();await expect(page.getByText("Aún no tienes direcciones",{exact:false})).toBeVisible();await page.getByRole("button",{name:"Añadir dirección"}).click();for(const [label,value]of [["Nombre de la dirección","Casa"],["Departamento","San Salvador"],["Municipio","San Salvador Centro"],["Dirección detallada","Dirección ficticia 123"]]){const field=page.getByLabel(label,{exact:true});if(label==="Departamento"||label==="Municipio")await field.selectOption(value);else await field.fill(value);}await page.getByRole("button",{name:"Guardar dirección",exact:true}).click();await expect(page.getByRole("heading",{name:"Casa",exact:true})).toBeVisible();
});
test("historial paginado, detalle propio y ajeno rechazado",async({context,page})=>{
  await setupCustomer(context);await page.goto("/cuenta/pedidos/");await page.getByRole("link",{name:"Siguiente",exact:true}).click();await expect(page.getByText("Página 2 de 2")).toBeVisible();await page.getByRole("link",{name:"Ver solicitud"}).click();await expect(page.getByRole('dialog').getByText("DEMO-FIXTURE-ONLY",{exact:true})).toBeVisible();await page.goto("/cuenta/pedidos/?id=99999999-9999-4999-8999-999999999999");await expect(page.locator("main").getByRole("alert")).toContainText("No encontramos");
});
test("logout limpia datos en dos pestañas y preserva bolsa",async({context,page})=>{
  await setupCustomer(context);await page.goto("/cuenta/");await expect(page.getByLabel("Nombre completo")).toHaveValue("Valeria Ejemplo");const other=await context.newPage();await other.goto("/cuenta/pedidos/");await expect(other.getByText("DEMO-FIXTURE-ONLY",{exact:true})).toBeVisible();await page.getByRole("button",{name:"Cerrar sesión",exact:true}).click();await expect(other.getByText("DEMO-FIXTURE-ONLY",{exact:true})).toHaveCount(0);await expect(page.getByLabel("Nombre completo")).toHaveCount(0);expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("force-cart")!).state.items.length)).toBe(1);
});
test("callback inválido limpia URL y sesión normal no habilita reset",async({context,page})=>{
  await setupCustomer(context);await page.goto("/cuenta/callback/?error=access_denied&error_description=fixture");await expect(page.locator("main").getByRole("alert")).toContainText("enlace no es válido");await expect(page).toHaveURL(/\/cuenta\/callback\/$/);await page.goto("/cuenta/restablecer-contrasena/");await expect(page.locator("main").getByRole("alert")).toContainText("enlace de recuperación válido");await expect(page.getByLabel("Contraseña",{exact:true})).toHaveCount(0);
});
test("callback auténtico simulado confirma y recuperación distingue evento",async({context,page})=>{
  await setupCustomer(context,{authenticated:false});const fixture=session();const hash=new URLSearchParams({access_token:fixture.access_token,refresh_token:fixture.refresh_token,expires_in:"3600",token_type:"bearer",type:"signup"});await page.goto(`/cuenta/callback/#${hash}`);await expect(page.getByText("Tu identidad se verificó.",{exact:false})).toBeVisible();await expect(page).toHaveURL(/\/cuenta\/callback\/$/);
  hash.set("type","recovery");await page.goto(`/cuenta/restablecer-contrasena/#${hash}`);await expect(page.getByLabel("Contraseña",{exact:true})).toBeVisible();await page.reload();await expect(page.getByLabel("Contraseña",{exact:true})).toBeVisible();await page.getByLabel("Contraseña",{exact:true}).fill("new-fixture-password");await page.getByLabel("Confirmar contraseña",{exact:true}).fill("new-fixture-password");await page.getByRole("button",{name:"Guardar nueva contraseña"}).click();await expect(page.getByText("Contraseña actualizada.",{exact:false})).toBeVisible();
});
test("confirmación directa sin identificador no inventa pedidos",async({context,page})=>{await setupCustomer(context);await page.goto("/pedido/confirmacion/");await expect(page.getByText("No hay una solicitud válida",{exact:false})).toBeVisible();await expect(page.getByText("DEMO-FIXTURE-ONLY")).toHaveCount(0);});

test("dos pestañas confirman con una sola intención y descuentan una vez",async({context,page})=>{
  const {sent}=await setupCustomer(context);const other=await context.newPage();
  for(const current of [page,other]){await current.goto("/pedido/");await current.getByRole("radio").check();await current.getByRole("button",{name:"Revisar mi solicitud"}).click();}
  await Promise.all([page.getByRole("button",{name:"Aceptar",exact:true}).click(),other.getByRole("button",{name:"Aceptar",exact:true}).click()]);
  await expect(page).toHaveURL(/cuenta\/pedidos\/\?id=/);await expect(other).toHaveURL(/cuenta\/pedidos\/\?id=/);expect(sent).toHaveLength(2);expect(sent[0]).toEqual(sent[1]);expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("force-cart")!).state.confirmedIntents.length)).toBe(1);
});
test("solicitud de recuperación y contraseña incorrecta",async({context,page})=>{
  await setupCustomer(context,{authenticated:false});await page.goto("/cuenta/recuperar/");await page.getByLabel("Correo electrónico",{exact:true}).fill("customer@example.test");await page.getByRole("button",{name:"Enviar enlace de recuperación"}).click();await expect(page.getByText("Si la cuenta puede recibir",{exact:false})).toBeVisible();
  await page.route("**/auth/v1/token**",route=>route.fulfill({status:400,json:{code:"invalid_credentials",msg:"Invalid login credentials"}}));await page.goto("/cuenta/ingresar/");await page.getByLabel("Correo electrónico",{exact:true}).fill("customer@example.test");await page.getByLabel("Contraseña",{exact:true}).fill("incorrect-fixture");await page.getByRole("button",{name:"Ingresar a mi cuenta",exact:true}).click();await expect(page.locator("main").getByRole("alert")).toContainText("No pudimos completar el acceso");
});
test("sesión vencida se renueva mediante el SDK sin perder la bolsa",async({context,page})=>{
  await setupCustomer(context);const expired=session();expired.expires_at=Math.floor(Date.now()/1000)-120;await context.addInitScript(s=>localStorage.setItem("force-studio-auth",JSON.stringify(s)),expired);let refreshed=0;await page.route("**/auth/v1/token**",route=>{refreshed++;return route.fulfill({json:session()});});await page.goto("/cuenta/");await expect(page.getByLabel("Nombre completo")).toHaveValue("Valeria Ejemplo");expect(refreshed).toBeGreaterThan(0);
});

test("un replay rechazado no permite olvidar un primer envío incierto",async({context,page})=>{
  await setupCustomer(context,{orderFailure:599});await page.route("**/api/v1/customer/orders",route=>route.abort());await page.goto("/pedido/");await page.getByRole("radio").check();await page.getByRole("button",{name:"Revisar mi solicitud"}).click();await page.getByRole("button",{name:"Aceptar",exact:true}).click();await expect(page.locator("main").getByRole("alert")).toBeVisible();await page.route("**/api/v1/customer/orders",route=>route.fulfill({status:401,json:{error:{code:"http_401"}}}));await page.getByRole("button",{name:"Comprobar mi solicitud"}).click();await expect(page.locator("main").getByRole("alert")).toContainText("sesión venció");await expect(page.getByRole("button",{name:"Corregir datos del intento rechazado"})).toHaveCount(0);
});
test("token_hash se procesa sin confundirlo con fragmento implícito",async({context,page})=>{
  await setupCustomer(context,{authenticated:false});let verified=0;await page.route("**/auth/v1/verify",route=>{verified++;return route.fulfill({json:session()});});await page.goto("/cuenta/callback/?token_hash=fixture-otp-only&type=signup");await expect(page.getByText("Tu identidad se verificó.",{exact:false})).toBeVisible();expect(verified).toBe(1);await expect(page).toHaveURL(/\/cuenta\/callback\/$/);
});
test("la dirección elegida se conserva al volver y recargar",async({context,page})=>{
  await setupCustomer(context);await page.goto("/pedido/");await page.getByRole("radio").check();await page.getByRole("link",{name:"Gestionar mis direcciones"}).click();await page.goto("/pedido/");await expect(page.getByRole("radio")).toBeChecked();await page.reload();await expect(page.getByRole("radio")).toBeChecked();
});
