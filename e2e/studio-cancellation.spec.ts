import {test,expect} from '@playwright/test';
import {operationalMocks,signInStudio,fixtureOrders} from './studio-operational-fixtures';

test('Studio shows customer reason and date and blocks verification action',async({page})=>{
 await operationalMocks(page);const order={...fixtureOrders[0],status:'cancelled',payment_status:'pending',items:[],cancellation:{can_cancel:false,reason:'change_selection',comment:'Fixture explanation',cancelled_at:'2026-10-30T12:00:00Z'}};
 await page.route(`**/api/v1/admin/orders/${order.id}`,route=>route.fulfill({json:{data:order}}));await signInStudio(page,`/admin/pedidos/?pedido=${order.id}`);const panel=page.locator('.atelier-dialog');await expect(panel.getByRole('heading',{name:'Cancelación solicitada por la clienta'})).toBeVisible();await expect(panel).toContainText('Quiero cambiar mi selección');await expect(panel).toContainText('Fixture explanation');await expect(panel.getByRole('button',{name:'Marcar como verificado',exact:true})).toHaveCount(0);await expect(panel).toContainText('no puede marcarse como verificada');
});
