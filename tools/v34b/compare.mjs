import {chromium} from '@playwright/test';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {phase,projection} from './v33-math.mjs';
const gate=JSON.parse(readFileSync(process.argv[2],'utf8'));
const report={status:'HOLD',static:[],temporal:[],holdouts:[448,1366],fractions:[.091,.327,.659,.913],stoppedOnRestriction:!!gate.stoppedOnRestriction,limitations:['Native metric field denotes aligned; oldNative denotes centered. Absolute chain is diagnostic only.','Reduced-motion static screenshots are compared separately from deterministic active clocks.','Temporal phases are new test phases; no adjustment from their results.','Absolute layout remains inferred; geometry oracle compares centered rectangles.','Original artwork remains placeholders; no screenshots or raw URL/media bytes emitted.','No API or external origin requests.']};
let stopped=report.stoppedOnRestriction;
const hash=s=>createHash('sha256').update(s).digest('hex'),browser=await chromium.launch({headless:true});
const n=x=>Math.round(x*10000)/10000;
async function open(width,dpr,profile,active){
 const production=profile==='production',context=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:dpr,reducedMotion:active?'no-preference':'reduce',serviceWorkers:'block'}),page=await context.newPage();
 const state={status:null,errors:0,blocked:0,assets:[]};
 page.on('pageerror',()=>state.errors++);
 if(production){
  await page.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());if(stopped||u.origin!=='https://promer.ai'||q.method()!=='GET'||!['document','script','stylesheet','image','font','media'].includes(q.resourceType())){state.blocked++;await r.abort();return}await r.continue()});
  page.on('response',r=>{if([403,429].includes(r.status()))stopped=true;if(['image','font'].includes(r.request().resourceType())&&r.status()===200)state.assets.push({type:r.request().resourceType(),urlHash:hash(r.url()),mime:(r.headers()['content-type']??'').split(';')[0]})});
 }
 try{const response=await page.goto(production?'https://promer.ai/':'http://127.0.0.1:3101/?recovery='+profile,{waitUntil:'domcontentloaded',timeout:35000});state.status=response?.status()??0;if(!production)await page.waitForFunction(p=>document.documentElement.dataset.recoveryProfile===p,profile);await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,2000))]));await page.waitForTimeout(900);}catch(e){state.error=e.name}
 return {page,context,state,production,profile};
}
async function clock(o,q){
 return o.page.evaluate(async({q,production})=>{
  const all=document.getAnimations();const cards=all.filter(a=>{const e=a.effect,t=e?.getTiming();return e?.target instanceof Element&&t?.iterations===Infinity&&e.getKeyframes().some(k=>k.transform!==undefined)&&(production?e.target.parentElement&&getComputedStyle(e.target.parentElement).perspective==='2050px':e.target.classList.contains('v31-phase-card'))});
  for(const a of all)a.pause();await Promise.allSettled(all.map(a=>a.ready));
  for(const a of all)a.currentTime=0;
  for(const a of cards)a.currentTime=Number(a.effect.getTiming().duration)*q;
  const n=x=>Math.round(x*10000)/10000;
  const tracks=cards.map(a=>{const e=a.effect.target,t=a.effect.getTiming(),b=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect(),s=getComputedStyle(e);return {duration:Number(t.duration),delay:t.delay,x:n(b.x-(p.x+p.width/2)),y:n(b.y-(p.y+p.height/2)),w:n(b.width),h:n(b.height),opacity:Number(s.opacity),matrix:s.transform}});
  // Phase wrapper is display:contents; use the original showcase center instead.
  if(!production&&cards.length&&getComputedStyle(cards[0].effect.target.parentElement).display==='contents'){const p=cards[0].effect.target.closest('.v31-phase-showcase').getBoundingClientRect();cards.forEach((a,i)=>{const b=a.effect.target.getBoundingClientRect();tracks[i].x=n(b.x-p.x-p.width/2);tracks[i].y=n(b.y-p.y-p.height/2)})}
  return tracks;
 },{q,production:o.production});
}
async function measure(o){return o.page.evaluate(()=>{const n=x=>Math.round(x*10000)/10000;const rect=e=>{const b=e.getBoundingClientRect();return {x:n(b.x),y:n(b.y),w:n(b.width),h:n(b.height)}};const h=document.querySelector('h1');const card=[...document.getAnimations()].map(a=>a.effect?.target).find(e=>e instanceof Element&&e.parentElement&&getComputedStyle(e.parentElement).perspective==='2050px')??document.querySelector('.v33-orbit .v31-phase-card');const chain=[];if(card)for(let e=card,i=0;e&&i<6;e=e.parentElement,i++){const s=getComputedStyle(e);chain.push({...rect(e),position:s.position,left:s.left,top:s.top,width:s.width,height:s.height,transformOrigin:s.transformOrigin,perspectiveOrigin:s.perspectiveOrigin,perspective:s.perspective,transformStyle:s.transformStyle,overflow:s.overflow,contain:s.contain,willChange:s.willChange,backfaceVisibility:s.backfaceVisibility,display:s.display,offsetLeft:e.offsetLeft,offsetTop:e.offsetTop})}return {chain,fontSize:h?getComputedStyle(h).fontSize:null,scroll:document.documentElement.scrollWidth,h1:h?rect(h):null,inline:[...document.querySelectorAll('h1 img,.v31-inline-stack i')].map(e=>({...rect(e),nw:e.naturalWidth??null,nh:e.naturalHeight??null})),images:document.images.length}})}
async function shot(o,active){return o.page.screenshot({animations:active?'allow':'disabled',timeout:20000})}
async function diff(a,b){const page=await browser.newPage();try{return await page.evaluate(async({a,b})=>{async function decode(s){const bmp=await createImageBitmap(await(await fetch('data:image/png;base64,'+s)).blob());const c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;const ctx=c.getContext('2d');ctx.drawImage(bmp,0,0);return ctx.getImageData(0,0,c.width,c.height).data}const x=await decode(a),y=await decode(b);if(x.length!==y.length)throw Error('dimension');let sum=0,exact=0;for(let i=0;i<x.length;i+=4){const d=Math.abs(x[i]-y[i])+Math.abs(x[i+1]-y[i+1])+Math.abs(x[i+2]-y[i+2]);sum+=d;exact+=d===0?1:0}return {mae:sum/(x.length/4*3),exactPixelRatio:exact/(x.length/4),pixels:x.length/4}},{a:a.toString('base64'),b:b.toString('base64')})}finally{await page.close()}}
async function runCase(width,dpr,active){
 const opened=[],row={width,dpr,holdout:report.holdouts.includes(width),active,frames:[]};
 try{
  for(const profile of ['production','phase','centered','aligned']){if(stopped)break;const o=await open(width,dpr,profile,active);opened.push(o);if(o.state.status!==200||o.state.error)break}
  row.states=Object.fromEntries(opened.map(o=>[o.profile,o.state]));
  if(stopped||opened.length!==4||opened.some(o=>o.state.status!==200||o.state.error))return row;
  row.metrics=Object.fromEntries(await Promise.all(opened.map(async o=>[o.profile,await measure(o)])));
  for(const q of active?report.fractions:[null]){
   if(stopped)break;
   const tracks=active?Object.fromEntries(await Promise.all(opened.map(async o=>[o.profile,await clock(o,q)]))):null;
   const images=await Promise.all(opened.map(o=>shot(o,active)));const f={q,phase:await diff(images[0],images[1]),oldNative:await diff(images[0],images[2]),native:await diff(images[0],images[3]),tracks};
   if(active){
    f.repeatExact=(await shot(opened[3],true)).equals(images[3]);f.geometry={};
    for(const p of ['production','phase','centered','aligned']){const a=tracks[p];let max=0,mean=0,op=0;for(const t of a){const expected=projection(phase(q*t.duration,t.delay,t.duration),width<=520?.686:1);const errors=['x','y','w','h'].map(k=>Math.abs(t[k]-expected[k]));max=Math.max(max,...errors);mean+=errors.reduce((s,x)=>s+x,0);op=Math.max(op,Math.abs(t.opacity-expected.opacity))}f.geometry[p]={tracks:a.length,max,mean:a.length?mean/(a.length*4):null,opacityError:op}}
   }
   row.frames.push(f);
  }
 }catch(e){row.error=e.name}finally{await Promise.allSettled(opened.map(o=>o.context.close()))}
 return row;
}
try{
 for(const [w,d] of [[320,1],[360,1],[390,1],[768,1],[1024,1],[1280,1],[1440,1],[448,1],[1366,1],[360,2],[1280,3]]){if(stopped)break;report.static.push(await runCase(w,d,false))}
 for(const [w,d] of [[448,1],[1366,1],[1366,2],[1280,3]]){if(stopped)break;report.temporal.push(await runCase(w,d,true))}
 const all=[...report.static,...report.temporal];const frames=all.flatMap(r=>r.frames);const complete=!stopped&&report.static.length===11&&report.temporal.length===4&&report.static.every(r=>r.frames.length===1)&&report.temporal.every(r=>r.frames.length===4)&&all.every(r=>!r.error&&['production','phase','centered','aligned'].every(p=>r.states?.[p]?.status===200&&r.states[p].errors===0)&&r.metrics?.aligned?.scroll<=r.width);
 const geometry=report.temporal.flatMap(r=>r.frames).map(f=>f.geometry?.aligned);
 report.acceptance={complete,frames:frames.length,improved:frames.filter(f=>f.native.mae<f.phase.mae).length,regressed:frames.filter(f=>f.native.mae>f.phase.mae).length,equal:frames.filter(f=>f.native.mae===f.phase.mae).length,phaseMean:frames.length?frames.reduce((s,f)=>s+f.phase.mae,0)/frames.length:null,nativeMean:frames.length?frames.reduce((s,f)=>s+f.native.mae,0)/frames.length:null,nativeGeometryMax:geometry.length?Math.max(...geometry.map(g=>g.max)):null,nativeOpacityMax:geometry.length?Math.max(...geometry.map(g=>g.opacityError)):null,geometryComplete:geometry.length===16&&geometry.every(g=>g.tracks===12&&g.max<.01&&g.opacityError<.00001),repeatExact:report.temporal.flatMap(r=>r.frames).filter(f=>f.repeatExact).length};
 report.acceptance.centeredMean=frames.length?frames.reduce((s,f)=>s+f.oldNative.mae,0)/frames.length:null;
 report.acceptance.centeredImproved=frames.filter(f=>f.oldNative.mae<f.phase.mae).length;
 report.acceptance.centeredRegressed=frames.filter(f=>f.oldNative.mae>f.phase.mae).length;
 const cg=report.temporal.flatMap(r=>r.frames).map(f=>f.geometry?.centered);
 report.acceptance.centeredGeometryMax=cg.length?Math.max(...cg.map(g=>g.max)):null;
 report.acceptance.centeredGeometryComplete=cg.length===16&&cg.every(g=>g.tracks===12&&g.max<.01&&g.opacityError<.00001);
 report.acceptance.centeredEligible=false; // centered has no repeat-PNG gate in this experiment; geometry only.
 report.acceptance.nativeField='aligned candidate; oldNative field is centered';
 report.acceptance.eligible=complete&&report.acceptance.regressed===0&&report.acceptance.improved>0&&report.acceptance.geometryComplete&&report.acceptance.repeatExact===16;
}finally{report.stoppedOnRestriction=stopped;await browser.close();writeFileSync(process.argv[3],JSON.stringify(report,null,2));console.log(JSON.stringify({acceptance:report.acceptance,static:report.static.map(r=>({width:r.width,dpr:r.dpr,error:r.error,states:r.states&&Object.fromEntries(Object.entries(r.states).map(([k,v])=>[k,v.status])),frames:r.frames.map(f=>({phase:f.phase.mae,native:f.native.mae}))})),temporal:report.temporal.map(r=>({width:r.width,dpr:r.dpr,error:r.error,frames:r.frames.map(f=>({q:f.q,phase:f.phase.mae,native:f.native.mae,geometry:f.geometry,repeat:f.repeatExact}))}))}))}
