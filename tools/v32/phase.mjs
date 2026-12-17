import {chromium} from '@playwright/test';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
const gate=JSON.parse(readFileSync(process.argv[2],'utf8'));
const widths=[320,390,768,1024,1440,360,1280],profiles=['baseline','repair','phase'];
const report={status:'HOLD',comparisons:[],oracle:[],holdouts:[360,1280],stoppedOnRestriction:!!gate.stoppedOnRestriction,limitations:['No original assets or screenshots published; asset URL digests include query, bytes only for bounded responses already requested.','Projected bounding boxes are a surrogate, not original perspective or exact motion.','Production network same-origin public GET document and static assets only, no API traffic.','Holdout widths not used to tune this tested candidate.']};
let stopped=report.stoppedOnRestriction;
const browser=await chromium.launch({headless:true});
const hash=s=>createHash('sha256').update(s).digest('hex');
const n=x=>Math.round(x*10000)/10000;
async function capture(width,production,profile){
 const context=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
 const page=await context.newPage();let errors=0,blocked=0;const assets=[],tasks=[];
 if(production){
  await page.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());if(stopped||u.origin!=='https://promer.ai'||q.method()!=='GET'||!['document','script','stylesheet','image','font','media'].includes(q.resourceType())){blocked++;await r.abort();return}await r.continue()});
  page.on('response',r=>{if([403,429].includes(r.status()))stopped=true;const type=r.request().resourceType();if(!['image','font','media'].includes(type)||r.status()!==200)return;
   const u=new URL(r.url()),len=Number(r.headers()['content-length']??0),entry={pathHash:hash(u.origin+u.pathname),urlHash:hash(u.href),type,mime:(r.headers()['content-type']??'').split(';')[0],bytes:null,sha256:null};assets.push(entry);
   if(!stopped&&type!=='media'&&tasks.length<100&&(len===0||len<=2*1024*1024))tasks.push((async()=>{await r.finished();if(stopped)return;const sizes=await r.request().sizes();if(sizes.responseBodySize<=0||sizes.responseBodySize>2*1024*1024)return;const b=await r.body();if(b.length<=2*1024*1024){entry.bytes=b.length;entry.sha256=hash(b)}})().catch(()=>{}));
  });
 }
 page.on('pageerror',()=>errors++);
 try{
  const url=production?'https://promer.ai/':'http://127.0.0.1:3101/?recovery='+profile;
  const res=await page.goto(url,{waitUntil:'domcontentloaded',timeout:35000});const status=res?.status()??0;
  if((production&&stopped)||status!==200)return {status,errors,blocked};
  if(!production)await page.waitForFunction(p=>document.documentElement.dataset.recoveryProfile===p,profile);
  await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,2000))]));await page.waitForTimeout(900);
  if(production&&stopped)return {status,errors,blocked};
  const raw=await page.evaluate(()=>{
   const n=x=>Math.round(x*10000)/10000;
   function rect(e){if(!e)return null;const b=e.getBoundingClientRect();return {x:n(b.x),y:n(b.y),w:n(b.width),h:n(b.height)}}
   function geom(e){if(!e)return null;const s=getComputedStyle(e);return {...rect(e),size:s.fontSize,line:s.lineHeight,weight:s.fontWeight,letter:s.letterSpacing}}
   const offending=[...document.querySelectorAll('body *')].flatMap(e=>{const b=e.getBoundingClientRect(),s=getComputedStyle(e);if(!b.width||!b.height||s.position==='fixed'||b.right<=innerWidth+.05&&b.left>=-.05)return [];
    // Exclude descendants intentionally clipped in a scroll/hidden ancestor.
    for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement){const t=getComputedStyle(a);if(['hidden','clip','auto','scroll'].includes(t.overflowX))return []}
    const cl=[...e.classList].filter(x=>/^[a-zA-Z0-9_-]{1,45}$/.test(x)).slice(0,5);
    return [{tag:e.tagName,classes:cl,...rect(e),scroll:e.scrollWidth,client:e.clientWidth}];
   }).slice(0,35);
   const imgs=[...document.images].map(e=>({identity:e.currentSrc||e.src,insideH1:!!e.closest('h1'),loaded:e.complete&&e.naturalWidth>0,nw:e.naturalWidth,nh:e.naturalHeight,...rect(e)}));
   return {h1:geom(document.querySelector('h1')),header:rect(document.querySelector('header')),scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,offending,imgs,forms:document.forms.length,animations:document.getAnimations().length};
  });
  raw.imgs=raw.imgs.map(({identity,...x})=>({...x,urlHash:hash(identity)}));
  const png=await page.screenshot({animations:'disabled',timeout:15000});
  let phase=null;
  if(production&&[320,768,1440].includes(width)&&!stopped){
   phase=await page.evaluate(()=>{
    const n=x=>Math.round(x*10000)/10000;
    const safeTransform=x=>typeof x==='string'&&x.length<400&&/^(?:none|[a-zA-Z0-9.,+%() \-]+)$/.test(x)&&!/(url|var|calc)/i.test(x)?x:null;
    const get=e=>{const b=e.getBoundingClientRect(),s=getComputedStyle(e);return {x:n(b.x),y:n(b.y),w:n(b.width),h:n(b.height),transform:safeTransform(s.transform),opacity:Number(s.opacity),perspective:safeTransform(s.perspective),transformOrigin:safeTransform(s.transformOrigin),transformStyle:s.transformStyle}};
    const anims=document.getAnimations().filter(a=>a.effect?.target instanceof Element&&a.effect.getKeyframes().some(k=>k.transform!==undefined)).slice(0,12);
    return anims.map((a,i)=>{const e=a.effect,t=e.getTiming(),target=e.target,d=Number(t.duration),prior=a.currentTime,state=a.playState;
     const keys=e.getKeyframes().map(k=>({offset:k.computedOffset,easing:safeTransform(k.easing),transform:safeTransform(k.transform),opacity:k.opacity==null?null:Number(k.opacity)}));
     const ancestors=[];for(let p=target.parentElement,j=0;p&&j<5;p=p.parentElement,j++)ancestors.push(get(p));
     const samples=[];if(d>0){a.pause();for(const f of [0,1/48,1/24,1/12,1/4,1/2,3/4,23/24]){a.currentTime=d*f;samples.push({fraction:f,...get(target)})}a.currentTime=prior;if(state==='running')a.play()}
     return {i,duration:d,delay:t.delay,easing:safeTransform(t.easing),keys,ancestors,samples};
    });
   });
  }
  await Promise.allSettled(tasks);
  return {status,errors,blocked,metrics:raw,assets,phase,png};
 }catch(e){return {error:e.name,errors,blocked}}finally{await context.close()}
}
async function diff(a,b){if(!a.png||!b.png)return null;const page=await browser.newPage();try{return await page.evaluate(async({a,b})=>{async function decode(s){const bmp=await createImageBitmap(await(await fetch('data:image/png;base64,'+s)).blob());const c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;const ctx=c.getContext('2d');ctx.drawImage(bmp,0,0);return ctx.getImageData(0,0,c.width,c.height).data}const x=await decode(a),y=await decode(b);if(x.length!==y.length)throw Error('dimension');let sum=0,exact=0;for(let i=0;i<x.length;i+=4){const d=Math.abs(x[i]-y[i])+Math.abs(x[i+1]-y[i+1])+Math.abs(x[i+2]-y[i+2]);sum+=d;exact+=d===0?1:0}return {mae:sum/(x.length/4*3),exactPixelRatio:exact/(x.length/4),pixels:x.length/4}},{a:a.png.toString('base64'),b:b.png.toString('base64')})}finally{await page.close()}}
const safe=({png,phase,...x})=>x;
try{
 for(const width of widths){if(stopped)break;const a=await capture(width,true);const row={width,holdout:report.holdouts.includes(width),production:safe(a),profiles:{}};if(a.phase)report.oracle.push({width,tracks:a.phase});if(!stopped)for(const p of profiles){const b=await capture(width,false,p);row.profiles[p]={...safe(b),pixel:await diff(a,b)}}report.comparisons.push(row);}
 report.acceptance={};
 for(const p of profiles.slice(1)){const rows=report.comparisons.map(r=>({width:r.width,base:r.profiles.baseline?.pixel?.mae??null,mae:r.profiles[p]?.pixel?.mae??null,scroll:r.profiles[p]?.metrics?.scrollWidth??null,errors:r.profiles[p]?.errors??null}));
  const complete=rows.length===widths.length&&!stopped&&report.comparisons.every(r=>r.production.status===200&&r.production.errors===0&&r.profiles[p]?.status===200)&&rows.every(r=>r.base!==null&&r.mae!==null&&r.scroll!==null&&r.errors===0);
  const mean=complete?rows.reduce((s,r)=>s+r.mae,0)/rows.length:null,baseline=complete?rows.reduce((s,r)=>s+r.base,0)/rows.length:null;
  report.acceptance[p]={complete,mean,baseline,rows,eligible:complete&&rows.every(r=>r.scroll<=r.width&&r.mae<=r.base)&&mean<baseline,geometryOnly:complete&&rows.every(r=>r.scroll<=r.width&&r.mae<=r.base)&&mean===baseline};
 }
}finally{report.stoppedOnRestriction=stopped;await browser.close();writeFileSync(process.argv[3],JSON.stringify(report,null,2));console.log(JSON.stringify({stopped,acceptance:report.acceptance,oracle:report.oracle.map(x=>({width:x.width,tracks:x.tracks.length,samples:x.tracks.reduce((s,t)=>s+t.samples.length,0)})),observations:report.comparisons.map(r=>({width:r.width,production:r.production.status,h1:r.production.metrics?.h1,assets:r.production.assets?.length,offenders:r.profiles.baseline?.metrics?.offending?.slice(0,4),repairOffenders:r.profiles.repair?.metrics?.offending?.slice(0,4)}))}))}
