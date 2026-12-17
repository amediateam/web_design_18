import {test,expect} from '@playwright/test';
import routes from '../config/routes.json';
for(const r of routes)test('route '+r.path,async({page})=>{const response=await page.goto(r.path);expect(response?.status()).toBe(200);await expect(page.getByRole('heading',{level:1})).toBeVisible();await expect(page.getByText('Independent reconstruction',{exact:false})).toBeVisible()});
test('local form, no external requests',async({page})=>{const external:string[]=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:3100/'))external.push(r.url())});await page.goto('/');await page.getByLabel('Product URL').fill('https://example.com/product');await page.getByRole('button',{name:'Validate local draft'}).click();await expect(page.getByRole('status')).toHaveText('URL validated. Production generation is unavailable.');expect(external).toEqual([])});
test('unknown route',async({page})=>{expect((await page.goto('/unknown-route-fixture'))?.status()).toBe(404)});
test('mobile no horizontal overflow',async({page})=>{await page.setViewportSize({width:320,height:640});await page.goto('/');expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)});
