import {chromium} from '@playwright/test';
import {readFileSync,writeFileSync} from 'node:fs';
const manifest=JSON.parse(readFileSync(process.argv[2],'utf8'));
const result={status:'HOLD',comparisons:[],stoppedOnRestriction:manifest.stoppedOnRestriction,limitations:['Viewport screenshot MAE, not pixel-perfect acceptance.','Third-party resources and API requests blocked; production may render incomplete.','No screenshot or source data published.','Only first viewport pixels, geometry and computed style, no user interactions on production.']};
const browser=await chromium.launch({headless:true});
let stopped=manifest.stoppedOnRestriction;
async function snapshot(url,width,height,production){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
 const page=await context.newPage();let blocked=0,errors=0,restricted=0;const pending=new Set();
 if(production){
  await page.route('**/*',async route=>{const request=route.request();const u=new URL(request.url());if(stopped||u.origin!=='https://promer.ai'||request.method()!=='GET'||!['document','script','stylesheet','image','font','media'].includes(request.resourceType())){blocked++;await route.abort();return;}await route.continue();});
  page.on('response',r=>{if([403,429].includes(r.status())){stopped=true;restricted++;}});
 }
 page.on('pageerror',()=>errors++);
 try{
  const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:35000});const status=response?.status()??0;
  if(production&&(stopped||status!==200))return {status,blocked,errors,restricted};
  await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,1500))]));
  await page.waitForTimeout(900);
  if(production&&stopped)return {status,blocked,errors,restricted};
  const metrics=await page.evaluate(()=>{
   function describe(e){if(!e)return null;const b=e.getBoundingClientRect(),s=getComputedStyle(e);const n=x=>Math.round(x*100)/100;return {x:n(b.x),y:n(b.y),width:n(b.width),height:n(b.height),fontSize:s.fontSize,lineHeight:s.lineHeight,fontWeight:s.fontWeight,color:s.color,background:s.backgroundColor,fontFamily:s.fontFamily.slice(0,180)};}
   return {h1:describe(document.querySelector('h1')),header:describe(document.querySelector('header')),body:describe(document.body),h2Count:document.querySelectorAll('h2').length,formCount:document.querySelectorAll('form').length,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,animations:document.getAnimations().length,images:document.images.length,loadedImages:[...document.images].filter(x=>x.complete&&x.naturalWidth>0).length};
  });
  const png=await page.screenshot({animations:'disabled',timeout:15000});
  return {status,blocked,errors,restricted,metrics,png};
 }catch(e){return {error:e.name,blocked,errors,restricted}}finally{await context.close()}
}
try{
 for(const width of [320,768,1440]){
  if(stopped)break;
  const height=900;const a=await snapshot('https://promer.ai/',width,height,true);
  if(stopped){result.comparisons.push({width,height,production:{...a,png:undefined}});break;}
  const b=await snapshot('http://127.0.0.1:3101/',width,height,false);
  let pixel=null;
  if(a.png&&b.png){const page=await browser.newPage();try{pixel=await page.evaluate(async({a,b})=>{async function decode(s){const blob=await(await fetch('data:image/png;base64,'+s)).blob();const bitmap=await createImageBitmap(blob);const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;const ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0);return ctx.getImageData(0,0,c.width,c.height).data}const x=await decode(a),y=await decode(b);let total=0,exact=0;for(let i=0;i<x.length;i+=4){const d=Math.abs(x[i]-y[i])+Math.abs(x[i+1]-y[i+1])+Math.abs(x[i+2]-y[i+2]);total+=d;if(!d)exact++}return {mae:total/(x.length/4*3),exactPixelRatio:exact/(x.length/4),pixels:x.length/4}},{a:a.png.toString('base64'),b:b.png.toString('base64')});}finally{await page.close()}}
  result.comparisons.push({width,height,production:{...a,png:undefined},local:{...b,png:undefined},pixel});
 }
}finally{result.stoppedOnRestriction=stopped;await browser.close();writeFileSync(process.argv[3],JSON.stringify(result,null,2));console.log(JSON.stringify(result))}
