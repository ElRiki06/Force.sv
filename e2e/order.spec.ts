import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { setupCustomer } from "./customer-fixtures";
for (const width of [390,1440]) test(`Pedido visitante ${width}`, async ({ browser }) => {
 const context=await browser.newContext({viewport:{width,height:900}});await setupCustomer(context,{authenticated:false});const page=await context.newPage();
 await page.goto('/pedido/');await expect(page.getByRole('link',{name:'Ingresar a mi cuenta',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Confirmar solicitud DEMO',exact:true})).toHaveCount(0);
 expect((await new AxeBuilder({page}).include('main').analyze()).violations).toEqual([]);await page.getByRole('link',{name:'Ingresar a mi cuenta',exact:true}).click();await expect(page).toHaveURL(/cuenta\/ingresar/);await page.getByRole('button',{name:'Ingresar a mi cuenta',exact:true}).click();await expect(page.getByLabel('Correo electrónico',{exact:true})).toBeFocused();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('force-cart')!).state.items.length)).toBe(1);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:`artifacts/customer-login-${width}.png`,fullPage:true});await context.close();
});
