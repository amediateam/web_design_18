import {test,expect} from '@playwright/test';
test('repair responsive widths and form interaction',async({page})=>{
 for(const width of [320,360,390,768,1024,1280,1440]){
  await page.setViewportSize({width,height:900});await page.goto('/?recovery=repair');
  await expect(page.locator('html')).toHaveAttribute('data-recovery-profile','repair');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 }
 await page.getByLabel('Product URL').first().fill('https://example.com/product');await page.getByRole('button',{name:'Validate local draft'}).first().click();await expect(page.getByRole('status').first()).toHaveText('URL validated. Production generation is unavailable.');
});
test('phase mobile typography interpolation',async({page})=>{for(const width of [320,360,390]){await page.setViewportSize({width,height:900});await page.goto('/?recovery=phase');await expect(page.locator('html')).toHaveAttribute('data-recovery-profile','phase');expect(await page.locator('h1').evaluate(e=>parseFloat(getComputedStyle(e).fontSize))).toBeCloseTo(width*.123,1)}});
test('phase projected slots under reduced motion',async({page})=>{await page.emulateMedia({reducedMotion:'reduce'});for(const [width,centralW,centralH] of [[320,130.04,231.18],[768,189.56,337],[1440,189.56,337]]){await page.setViewportSize({width,height:900});await page.goto('/?recovery=phase');await expect(page.locator('html')).toHaveAttribute('data-recovery-profile','phase');const cards=page.locator('.v31-phase-card');await expect(cards).toHaveCount(12);const a=await cards.evaluateAll(els=>els.map(e=>{const b=e.getBoundingClientRect();return {w:b.width,h:b.height}}));expect(a[6].w).toBeCloseTo(centralW,0);expect(a[6].h).toBeCloseTo(centralH,0);expect(a[0].w).toBeLessThan(a[6].w);expect(a[0].h).toBeGreaterThan(a[6].h);expect(await cards.first().evaluate(e=>getComputedStyle(e).animationName)).toBe('none')}});
