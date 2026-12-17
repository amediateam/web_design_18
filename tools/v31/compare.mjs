import {chromium} from '@playwright/test';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
const gate=JSON.parse(readFileSync(process.argv[2],'utf8'));
const profiles=['baseline','structure'];
const widths=[320,390,768,1024,1440];
const report={status:'HOLD',comparisons:[],stoppedOnRestriction:gate.stoppedOnRestriction===true,limitations:['Restricted same-origin assets only; no external origins or API access.','No production imagery, source, text content, full URLs or screenshots published.','Image counts are DOM occurrences, not distinct files.','Reduced-motion snapshots only; motion metadata is not recovered animation logic.','All comparisons share one production frame per viewport; 390 and 1024 are newly measured widths; original three widths are calibration/regression only.']};
const browser=await chromium.launch({headless:true});
let stopped=report.stoppedOnRestriction;
const hash=s=>createHash('sha256').update(s).digest('hex');
async function snapshot(url,width,production,profile){
 const context=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
 const page=await context.newPage();let blocked=0,errors=0,restricted=0;const types={};const responseTasks=[];const assetResponses=[];
 if(production){
  await page.route('**/*',async route=>{const q=route.request();const u=new URL(q.url());const k=q.resourceType();if(stopped||u.origin!=='https://promer.ai'||q.method()!=='GET'||!['document','script','stylesheet','image','font','media'].includes(k)){blocked++;await route.abort();return}await route.continue()});
  page.on('response',r=>{if([403,429].includes(r.status())){stopped=true;restricted++}const k=r.request().resourceType();types[k]=(types[k]??0)+1;if(['image','font','media'].includes(k)&&r.status()===200){const u=new URL(r.url());const entry={urlHash:hash(u.origin+u.pathname),type:k,status:r.status(),contentType:(r.headers()['content-type']??'').split(';')[0]};assetResponses.push(entry);}});
 }
 page.on('pageerror',()=>errors++);
 try{
  const res=await page.goto(url,{waitUntil:'domcontentloaded',timeout:35000});const status=res?.status()??0;
  if(stopped&&production||status!==200)return {status,blocked,errors,restricted};
  if(!production)await page.waitForFunction(p=>document.documentElement.dataset.recoveryProfile===p,profile);
  await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,2000))]));
  await page.waitForTimeout(900);
  if(stopped&&production)return {status,blocked,errors,restricted};
  const raw=await page.evaluate(()=>{
   const n=x=>Math.round(x*100)/100;
   function geom(e){if(!e)return null;const b=e.getBoundingClientRect(),s=getComputedStyle(e);return {x:n(b.x),y:n(b.y),width:n(b.width),height:n(b.height),fontSize:s.fontSize,lineHeight:s.lineHeight,fontWeight:s.fontWeight,fontFamily:s.fontFamily.slice(0,160),color:s.color,letterSpacing:s.letterSpacing};}
   const images=[...document.images].map((e,i)=>{const b=e.getBoundingClientRect();let src=e.currentSrc||e.getAttribute('src')||'';let identity='',origin='none',ext='unknown';try{const u=new URL(src,location.href);origin=u.origin===location.origin?'same-origin':u.protocol==='data:'?'inline':'external';identity=u.protocol==='data:'?'inline:'+i:u.origin+u.pathname;ext=u.pathname.match(/\.([a-z0-9]{1,7})$/i)?.[1]?.toLowerCase()??'unknown';if(!['jpg','jpeg','png','svg','webp','avif','gif','ico','mp4','woff','woff2'].includes(ext))ext='unknown';}catch{}return {i,identity,origin,ext,x:n(b.x),y:n(b.y),width:n(b.width),height:n(b.height),naturalWidth:e.naturalWidth,naturalHeight:e.naturalHeight,loaded:e.complete&&e.naturalWidth>0,loading:e.loading,visible:b.width>0&&b.height>0&&b.bottom>0&&b.top<innerHeight,insideH1:!!e.closest('h1'),objectFit:getComputedStyle(e).objectFit}});
   const animations=document.getAnimations().map((a,i)=>{const e=a.effect;const t=e?.getTiming();const target=e?.target;return {i,kind:a.constructor.name,playState:a.playState,duration:typeof t?.duration==='number'?t.duration:null,delay:t?.delay??null,iterations:Number.isFinite(t?.iterations)?t.iterations:'infinite',direction:t?.direction??null,properties:e?.getKeyframes?Array.from(new Set(e.getKeyframes().flatMap(k=>Object.keys(k)).filter(k=>['transform','translate','opacity','scale','rotate','filter','offsetDistance'].includes(k)))):[],targetTag:target?.tagName??null,geometry:geom(target)}});
   return {h1:geom(document.querySelector('h1')),header:geom(document.querySelector('header')),body:geom(document.body),headings:[...document.querySelectorAll('h2')].map(geom),forms:[...document.forms].map(e=>({geometry:geom(e),inputs:[...e.querySelectorAll('input')].map(x=>({type:x.type,geometry:geom(x)}))})),scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,images,animations,fontFaces:[...document.fonts].map(f=>({family:f.family.slice(0,100),status:f.status,weight:f.weight,style:f.style})),interCheck:document.fonts.check('800 40px "Inter Variable"')};
  });
  raw.images=raw.images.map(({identity,...r})=>({...r,assetId:hash(identity)}));
  const png=await page.screenshot({animations:'disabled',timeout:15000});
  return {status,blocked,errors,restricted,types,assetResponses,metrics:raw,png};
 }catch(e){return {error:e.name,blocked,errors,restricted}}finally{await context.close()}
}
async function diff(a,b){
 if(!a.png||!b.png)return null;
 const p=await browser.newPage();try{return await p.evaluate(async({a,b})=>{async function decode(s){const bmp=await createImageBitmap(await(await fetch('data:image/png;base64,'+s)).blob());const c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;const ctx=c.getContext('2d');ctx.drawImage(bmp,0,0);return ctx.getImageData(0,0,c.width,c.height).data}const x=await decode(a),y=await decode(b);if(x.length!==y.length)throw Error('dimensions');let total=0,exact=0;for(let i=0;i<x.length;i+=4){const d=Math.abs(x[i]-y[i])+Math.abs(x[i+1]-y[i+1])+Math.abs(x[i+2]-y[i+2]);total+=d;if(!d)exact++}return {mae:total/(x.length/4*3),exactPixelRatio:exact/(x.length/4),pixels:x.length/4}},{a:a.png.toString('base64'),b:b.png.toString('base64')})}finally{await p.close()}
}
const safe=({png,...r})=>r;
const average=xs=>xs.reduce((s,x)=>s+x,0)/xs.length;
try{
 for(const width of widths){
  if(stopped)break;
  const a=await snapshot('https://promer.ai/',width,true);const row={width,height:900,production:safe(a),profiles:{}};
  if(stopped){report.comparisons.push(row);break}
  for(const profile of profiles){const b=await snapshot('http://127.0.0.1:3101/?recovery='+profile,width,false,profile);row.profiles[profile]={...safe(b),pixel:await diff(a,b)}}
  report.comparisons.push(row);
 }
 report.acceptance={};
 for(const profile of profiles.slice(1)){
  const valid=report.comparisons.length===widths.length&&report.comparisons.every(r=>r.production.status===200&&r.production.errors===0&&r.profiles.baseline?.pixel&&r.profiles[profile]?.pixel&&r.profiles[profile].status===200&&r.profiles[profile].errors===0&&r.profiles[profile].metrics.scrollWidth<=r.width);
  const rows=valid?report.comparisons.map(r=>({width:r.width,baseline:r.profiles.baseline.pixel.mae,candidate:r.profiles[profile].pixel.mae,delta:r.profiles[profile].pixel.mae-r.profiles.baseline.pixel.mae})):[];
  const mean=valid?average(rows.map(r=>r.candidate)):null;
  report.acceptance[profile]={valid,rows,mean,baselineMean:valid?average(rows.map(r=>r.baseline)):null,eligible:valid&&!stopped&&rows.every(r=>r.delta<=0)&&mean<average(rows.map(r=>r.baseline))};
 }
}finally{report.stoppedOnRestriction=stopped;await browser.close();writeFileSync(process.argv[3],JSON.stringify(report,null,2));console.log(JSON.stringify({stopped,acceptance:report.acceptance,observations:report.comparisons.map(r=>({width:r.width,status:r.production.status,images:r.production.metrics?.images.length,animations:r.production.metrics?.animations.length,forms:r.production.metrics?.forms.length,profiles:Object.fromEntries(Object.entries(r.profiles).map(([k,v])=>[k,{pixel:v.pixel,h1:v.metrics?.h1,header:v.metrics?.header}]))}))}))}
