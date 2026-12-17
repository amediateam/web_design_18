import {test,expect} from '@playwright/test';
import routes from '../config/routes.json';
for(const profile of ['type','geometry']){
 test(profile+' responsive and exact measured typography',async({page})=>{
  for(const [width,size,line] of [[320,39.36,45.9213],[768,64,64],[1440,90,90]]){
   await page.setViewportSize({width,height:900});await page.goto('/?recovery='+profile);
   await expect(page.locator('html')).toHaveAttribute('data-recovery-profile',profile);
   await page.evaluate(()=>document.fonts.ready);
   const m=await page.locator('h1').evaluate(e=>{const s=getComputedStyle(e);return {size:parseFloat(s.fontSize),line:parseFloat(s.lineHeight),weight:s.fontWeight,family:s.fontFamily,overflow:document.documentElement.scrollWidth,header:document.querySelector('header')!.getBoundingClientRect().height,loaded:document.fonts.check('800 40px "Inter Variable"')}});
   expect(m.size).toBeCloseTo(size,1);expect(m.line).toBeCloseTo(line,1);expect(m.weight).toBe('800');expect(m.family).toContain('Inter Variable');expect(m.loaded).toBe(true);expect(m.overflow).toBeLessThanOrEqual(width);if(profile==='geometry')expect(m.header).toBe(80);
  }
 });
 test(profile+' all 24 routes',async({page})=>{for(const r of routes){expect((await page.goto(r.path+'?recovery='+profile))?.status()).toBe(200);await expect(page.locator('html')).toHaveAttribute('data-recovery-profile',profile);await expect(page.getByRole('heading',{level:1})).toBeVisible()}});
 test(profile+' local state and no external traffic',async({page})=>{const external:string[]=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:3100/'))external.push(r.url())});await page.goto('/?recovery='+profile);await expect(page.locator('html')).toHaveAttribute('data-recovery-profile',profile);const b=page.getByRole('button',{name:'Product',exact:true});await b.click();await expect(b).toHaveAttribute('aria-expanded','true');await page.keyboard.press('Escape');await expect(b).toHaveAttribute('aria-expanded','false');await page.getByLabel('Product URL').first().fill('https://example.com/product');await page.getByRole('button',{name:'Validate local draft'}).first().click();await expect(page.getByRole('status').first()).toHaveText('URL validated. Production generation is unavailable.');await page.getByRole('button',{name:'What does this preview do?'}).click();await expect(page.getByRole('button',{name:'What does this preview do?'})).toHaveAttribute('aria-expanded','true');expect(external).toEqual([])});
}
