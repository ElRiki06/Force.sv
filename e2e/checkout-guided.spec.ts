import { test, expect, type Page } from '@playwright/test';
import { setupCustomer, savedAddress, profile, customerId, customerUser } from './customer-fixtures';
import { cartItem, product, variant, session, signInCustomer } from './customer-fixtures';
import AxeBuilder from '@axe-core/playwright';

async function edit(page:Page){await page.getByRole('button',{name:'Editar pedido',exact:true}).click();await page.getByRole('button',{name:'Entrar a editar'}).click();await expect(page.getByRole('dialog')).toHaveAccessibleName('Edita tu pedido');}
test('dependent locations, Spanish validation and checkbox geometry',async({page,context})=>{
 await setupCustomer(context);await page.goto('/pedido/');await page.getByRole('button',{name:'Añadir otra dirección'}).click();
 await page.getByRole('button',{name:'Guardar dirección',exact:true}).click();await expect(page.getByText('Dale un nombre a esta dirección, como Casa o Trabajo.',{exact:true})).toBeVisible();
 await expect(page.getByLabel('Municipio',{exact:true})).toBeDisabled();await page.getByLabel('Departamento',{exact:true}).selectOption('San Salvador');await page.getByLabel('Municipio',{exact:true}).selectOption('San Salvador Centro');await page.getByLabel('Departamento',{exact:true}).selectOption('La Libertad');await expect(page.getByLabel('Municipio',{exact:true})).toHaveValue('');
 const box=await page.getByRole('checkbox').boundingBox();expect(box!.width).toBeLessThan(30);expect(box!.height).toBeLessThan(30);
});
test('editing is a draft; Escape always asks and discard does not write',async({page,context})=>{
 await setupCustomer(context);let writes=0;page.on('request',r=>{if(r.method()!=='GET'&&r.url().includes('/customer/'))writes++;});await page.goto('/pedido/');await edit(page);
 await page.getByLabel('Cantidad',{exact:true}).fill('3');await page.getByLabel('Nombre completo',{exact:true}).fill('Ana Ejemplo');await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveAccessibleName('¿Quieres salir de la edición?');await page.getByRole('button',{name:'Seguir editando'}).click();await expect(page.getByLabel('Cantidad',{exact:true})).toHaveValue('3');await page.getByRole('button',{name:'Cancelar',exact:true}).click();await page.getByRole('button',{name:'Descartar cambios'}).click();expect(writes).toBe(0);await expect(page.getByText(/Talla .* ×1/)).toBeVisible();
});
test('central review cancels or edits without sending; accept sends once',async({page,context})=>{
 const {sent}=await setupCustomer(context);await page.goto('/pedido/');await page.getByRole('radio').check();await page.getByRole('button',{name:'Revisar mi solicitud'}).click();await expect(page.getByRole('dialog')).toHaveAccessibleName('¿Confirmamos tu selección?');await expect(page.getByRole('dialog')).toContainText(savedAddress.address);await page.getByRole('button',{name:'Cancelar',exact:true}).click();expect(sent).toHaveLength(0);
 await page.getByRole('button',{name:'Revisar mi solicitud'}).click();await page.getByRole('dialog').getByRole('button',{name:'Editar pedido',exact:true}).click();await page.getByRole('button',{name:'Seguir revisando'}).click();expect(sent).toHaveLength(0);
 await page.getByRole('button',{name:'Revisar mi solicitud'}).click();await page.getByRole('button',{name:'Aceptar',exact:true}).click();await expect(page).toHaveURL(/cuenta\/pedidos\/\?id=/);expect(sent).toHaveLength(1);
});
test('address checkpoint survives profile failure without repeating address POST',async({page,context})=>{
 await setupCustomer(context);let addressPosts=0,profileCalls=0;let contact=profile;
 await page.route('**/customer/addresses',route=>{if(route.request().method()==='POST'){addressPosts++;return route.fulfill({status:201,json:{data:{...savedAddress,id:'66666666-6666-4666-8666-666666666666',...route.request().postDataJSON()}}});}return route.fulfill({json:{data:[savedAddress]}});});
 await page.route('**/customer/me',route=>{if(route.request().method()!=='GET'){profileCalls++;if(profileCalls===1)return route.fulfill({status:503,json:{error:{code:'unavailable'}}});contact={...profile,...route.request().postDataJSON()};}return route.fulfill({json:{data:{user_id:customerId,email:customerUser.email,email_verified:true,profile_complete:true,profile:contact}}});});
 await page.goto('/pedido/');await page.getByRole('radio').check();await edit(page);await page.getByLabel('Nombre completo',{exact:true}).fill('Ana Ejemplo');await page.getByLabel('Dirección detallada',{exact:true}).fill('Calle ficticia 456');await page.getByRole('radio',{name:/Guardar como nueva/}).check();await page.getByRole('button',{name:'Guardar cambios',exact:true}).click();await page.getByRole('button',{name:'Guardar y salir'}).click();await expect(page.getByRole('dialog').getByRole('alert')).toContainText('La dirección se guardó.');
 await page.getByRole('button',{name:'Guardar cambios',exact:true}).click();await page.getByRole('button',{name:'Guardar y salir'}).click();await expect(page.getByRole('dialog')).toHaveCount(0);expect(addressPosts).toBe(1);expect(profileCalls).toBe(2);await expect(page.getByText(/Ana Ejemplo/)).toBeVisible();
});
for(const width of [390,768,1440])test(`editor responsive ${width}`,async({page,context})=>{
 await page.setViewportSize({width,height:900});await setupCustomer(context);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/pedido/');await edit(page);await expect(page.getByRole('button',{name:'Guardar cambios',exact:true})).toBeInViewport();
 expect(await page.getByRole('dialog').evaluate(d=>d.scrollWidth<=d.clientWidth)).toBe(true);await page.screenshot({path:`artifacts/guided-editor-${width}.png`});expect(errors).toEqual([]);
});
test('adding duplicate variants merges and saving changes cart once',async({page,context})=>{
 await setupCustomer(context);await page.goto('/pedido/');await page.getByRole('radio').check();await edit(page);
 await page.getByRole('combobox',{name:'Producto',exact:true}).selectOption(product.id);await page.getByRole('combobox',{name:'Color del artículo',exact:true}).selectOption(variant.colorId);await page.getByRole('combobox',{name:'Talla del artículo',exact:true}).selectOption(variant.id);await page.getByRole('button',{name:'Añadir a mi selección'}).click();await expect(page.getByLabel('Cantidad',{exact:true})).toHaveValue('2');
 await page.getByRole('button',{name:'Guardar cambios',exact:true}).click();await page.getByRole('button',{name:'Guardar y salir'}).click();await expect(page.getByRole('dialog')).toHaveCount(0);expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('force-cart')!).state.items[0].quantity)).toBe(2);
});
test('pending attempt from another tab blocks every account write',async({page,context})=>{
 await setupCustomer(context);let writes=0;page.on('request',r=>{if(r.method()!=='GET'&&r.url().includes('/customer/'))writes++;});await page.goto('/pedido/');await page.getByRole('radio').check();await edit(page);await page.getByLabel('Nombre completo',{exact:true}).fill('Otro Nombre');
 await page.evaluate(id=>localStorage.setItem(`force-checkout-intent:${id}`,'existing pending attempt'),customerId);await page.getByRole('button',{name:'Guardar cambios',exact:true}).click();await page.getByRole('button',{name:'Guardar y salir'}).click();await expect(page.getByRole('dialog').getByRole('alert')).toContainText('intento pendiente');expect(writes).toBe(0);
});
test('uncertain address POST is recovered by explicit selection, never repeated',async({page,context})=>{
 await setupCustomer(context);let writes=0;const created={...savedAddress,id:'66666666-6666-4666-8666-666666666666',label:'Trabajo',address:'Calle ficticia 456',is_default:false};
 await page.route('**/customer/addresses',route=>{if(route.request().method()==='POST'){writes++;return route.abort();}return route.fulfill({json:{data:writes?[savedAddress,created]:[savedAddress]}});});
 await page.goto('/pedido/');await page.getByRole('radio').check();await edit(page);await page.getByLabel('Dirección detallada',{exact:true}).fill(created.address);await page.getByRole('radio',{name:/Guardar como nueva/}).check();await page.getByRole('button',{name:'Guardar cambios',exact:true}).click();await page.getByRole('button',{name:'Guardar y salir'}).click();await expect(page.getByRole('button',{name:'Guardar cambios',exact:true})).toBeDisabled();
 await page.getByRole('button',{name:'Consultar direcciones guardadas'}).click();await page.getByRole('button',{name:/Trabajo · Calle ficticia/}).click();await expect(page.getByLabel('Dirección detallada',{exact:true})).toBeDisabled();await page.getByRole('button',{name:'Guardar cambios',exact:true}).click();await page.getByRole('button',{name:'Guardar y salir'}).click();await expect(page.getByRole('dialog')).toHaveCount(0);expect(writes).toBe(1);
});
test('profile validation after address save stays editable',async({page,context})=>{
 await setupCustomer(context);let patches=0;await page.route('**/customer/me',route=>{if(route.request().method()!=='GET'){patches++;return route.fulfill({status:422,json:{error:{code:'validation',fields:{phone:['Technical English should not leak']}}}});}return route.fulfill({json:{data:{user_id:customerId,email:customerUser.email,email_verified:true,profile_complete:true,profile}}});});
 await page.goto('/pedido/');await page.getByRole('radio').check();await edit(page);await page.getByLabel('Nombre completo',{exact:true}).fill('Ana Ejemplo');await page.getByLabel('Dirección detallada',{exact:true}).fill('Otra dirección ficticia');await page.getByRole('radio',{name:/Actualizar esta/}).check();await page.getByRole('button',{name:'Guardar cambios',exact:true}).click();await page.getByRole('button',{name:'Guardar y salir'}).click();await expect(page.getByLabel('Teléfono de contacto',{exact:true})).toBeEnabled();await expect(page.getByLabel('Dirección detallada',{exact:true})).toBeDisabled();await expect(page.getByRole('dialog')).not.toContainText('Technical English');expect(patches).toBe(1);
 await page.getByRole('button',{name:'Cancelar',exact:true}).click();await page.getByRole('button',{name:'Descartar cambios'}).click();await expect(page.getByRole('dialog')).toHaveCount(0);await expect(page.getByRole('radio')).toBeChecked();await expect(page.getByText('Otra dirección ficticia',{exact:false})).toBeVisible();await expect(page.getByText(/Conservamos lo ya guardado/)).toBeVisible();
});
test('cart changed from another tab is not overwritten',async({page,context})=>{
 await setupCustomer(context);await page.goto('/pedido/');await edit(page);
 await page.evaluate(cart=>{localStorage.setItem('force-cart',JSON.stringify({state:{items:[{...cart,quantity:4}]},version:1}));window.dispatchEvent(new StorageEvent('storage',{key:'force-cart'}));},cartItem);
 await expect(page.getByRole('button',{name:'Recargar selección'})).toBeVisible();await expect(page.getByRole('button',{name:'Guardar cambios',exact:true})).toBeDisabled();await page.getByRole('button',{name:'Recargar selección'}).click();await expect(page.getByLabel('Cantidad',{exact:true})).toHaveValue('4');
});
test('identity change clears private editor and prevents saving',async({page,context})=>{
 await setupCustomer(context);await page.goto('/pedido/');await edit(page);await page.getByLabel('Nombre completo',{exact:true}).fill('Private Draft');const other= session({...customerUser,id:'55555555-5555-4555-8555-555555555555'});
 let writes=0;page.on('request',r=>{if(['POST','PUT','PATCH','DELETE'].includes(r.method())&&r.url().includes('/customer/'))writes++;});
 const second=await context.newPage();await signInCustomer(second,other);await expect(page.getByRole('dialog')).toHaveCount(0);await expect(page.locator('input[value="Private Draft"]')).toHaveCount(0);expect(writes).toBe(0);await second.close();
});
test('editor accessibility and stage focus',async({page,context})=>{
 await setupCustomer(context);await page.goto('/pedido/');await edit(page);await expect(page.getByRole('heading',{name:'Edita tu pedido'})).toBeFocused();expect((await new AxeBuilder({page}).include('dialog').analyze()).violations).toEqual([]);await page.keyboard.press('Escape');await expect(page.getByRole('heading',{name:'¿Quieres salir de la edición?'})).toBeFocused();
});
test('account address copy preserves original and defaults only by explicit choice',async({page,context})=>{
 await setupCustomer(context);const sent:Record<string,unknown>[]=[];await page.route('**/customer/addresses',route=>{if(route.request().method()==='POST'){const body=route.request().postDataJSON();sent.push(body);return route.fulfill({status:201,json:{data:{...savedAddress,...body,id:'66666666-6666-4666-8666-666666666666'}}});}return route.fulfill({json:{data:[savedAddress]}});});
 await page.goto('/cuenta/direcciones/');await page.getByRole('button',{name:'Editar Casa'}).click();await page.getByLabel('Nombre de la dirección').fill('Trabajo');await page.getByRole('button',{name:'Guardar dirección',exact:true}).click();await expect(page.getByRole('dialog')).toHaveAccessibleName('¿Cómo guardamos esta dirección?');await expect(page.getByRole('dialog').getByRole('checkbox')).not.toBeChecked();await page.getByRole('dialog').getByRole('checkbox').check();await page.getByRole('button',{name:'Guardar como nueva dirección',exact:true}).click();await expect(page.getByText('Dirección guardada.',{exact:true})).toBeVisible();expect(sent).toHaveLength(1);expect(sent[0].is_default).toBe(true);
});
test('existing legacy location stays visible and is not silently converted',async({page,context})=>{
 await setupCustomer(context);await page.route('**/customer/addresses',route=>route.fulfill({json:{data:[{...savedAddress,municipality:'Soyapango'}]}}));await page.goto('/pedido/');await page.getByRole('radio').check();await edit(page);await expect(page.getByLabel('Municipio',{exact:true})).toHaveValue('Soyapango');await page.getByLabel('Departamento',{exact:true}).selectOption('La Libertad');await expect(page.getByLabel('Municipio',{exact:true})).toHaveValue('');await page.getByRole('button',{name:'Guardar cambios',exact:true}).click();await expect(page.getByLabel('Municipio',{exact:true})).toBeFocused();await expect(page.getByText('Selecciona tu municipio para preparar tu entrega.',{exact:true})).toBeVisible();
});
test('late profile GET cannot overwrite contact saved in the editor',async({page,context})=>{
 await setupCustomer(context);await page.goto('/pedido/');await page.getByRole('radio').check();await edit(page);
 let release:(()=>void)|undefined;let waiting=false;
 await page.route('**/customer/me',async route=>{
   if(route.request().method()==='GET'){waiting=true;await new Promise<void>(resolve=>{release=resolve;});return route.fulfill({json:{data:{user_id:customerId,email:customerUser.email,email_verified:true,profile_complete:true,profile}}});}
   return route.fulfill({json:{data:{user_id:customerId,email:customerUser.email,email_verified:true,profile_complete:true,profile:{...profile,...route.request().postDataJSON()}}}});
 });
 const next=session();next.access_token+='_renewed';const second=await context.newPage();await signInCustomer(second,next);await expect.poll(()=>waiting).toBe(true);
 await page.getByLabel('Nombre completo',{exact:true}).fill('Contacto Reciente');await page.getByRole('button',{name:'Guardar cambios',exact:true}).click();await page.getByRole('button',{name:'Guardar y salir'}).click();await expect(page.getByRole('dialog')).toHaveCount(0);const oldResponse=page.waitForResponse(r=>r.url().endsWith('/customer/me')&&r.request().method()==='GET');release?.();await oldResponse;await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await expect(page.getByText(/Contacto Reciente/)).toBeVisible();await second.close();
});
