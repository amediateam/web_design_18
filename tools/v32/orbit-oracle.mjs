import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const report=JSON.parse(readFileSync(process.argv[2],'utf8'));
const model={radius:620,perspective:2050,thetaStart:115,thetaEnd:-115,cardWidth:189.5625,cardHeight:337,mobileScale:.686,opacityKnots:[[0,0],[.15,0],[.19,.9],[.5,1],[.81,.9],[.85,0],[1,0]]};
function opacity(q){for(let i=1;i<model.opacityKnots.length;i++){const [a,x]=model.opacityKnots[i-1],[b,y]=model.opacityKnots[i];if(q<=b)return x+(y-x)*(q-a)/(b-a)}return 0}
function matrix(s){if(s.startsWith('matrix3d('))return s.slice(9,-1).split(',').map(Number);if(s.startsWith('matrix(')){const [a,b,c,d,e,f]=s.slice(7,-1).split(',').map(Number);return [a,b,0,0,c,d,0,0,0,0,1,0,e,f,0,1]}throw Error('unsupported matrix')}
const maximum={coefficient:0,translationPx:0,opacity:0,geometryPx:0};const perWidth=[];let checks=0,tracks=0;
assert.equal(report.oracle.length,3);
for(const o of report.oracle){
 assert.equal(o.tracks.length,12);const local={width:o.width,samples:0,maxGeometryPx:0};
 for(const t of o.tracks){
  tracks++;assert.equal(t.ancestors[0].perspective,'2050px');assert.equal(t.ancestors[0].transformStyle,'preserve-3d');assert.equal(t.keys.length,7);
  assert.equal(t.samples.length,8);
  for(const s of t.samples){
   const q=((s.fraction-t.delay/t.duration)%1+1)%1;
   const theta=(model.thetaStart+(model.thetaEnd-model.thetaStart)*q)*Math.PI/180,c=Math.cos(theta),sin=Math.sin(theta),R=model.radius;
   const actual=matrix(s.transform),expected=[c,0,-sin,0,0,1,0,0,sin,0,c,0,-R*sin,0,R*(1-c),1];
   assert.equal(actual.length,16);
   for(let i=0;i<16;i++){const e=Math.abs(actual[i]-expected[i]);const k=i<12?'coefficient':'translationPx';maximum[k]=Math.max(maximum[k],e)}
   maximum.opacity=Math.max(maximum.opacity,Math.abs(s.opacity-opacity(q)));
   const box=t.ancestors[0],cx=box.x+box.w/2,cy=box.y+box.h/2,scale=o.width===320?model.mobileScale:1,points=[];
   for(const x of [-model.cardWidth/2,model.cardWidth/2])for(const y of [-model.cardHeight/2,model.cardHeight/2]){
    const X=c*x-R*sin,Z=-sin*x+R*(1-c),p=model.perspective/(model.perspective-Z);
    points.push([cx+scale*X*p,cy+scale*y*p]);
   }
   const x=Math.min(...points.map(p=>p[0])),y=Math.min(...points.map(p=>p[1])),w=Math.max(...points.map(p=>p[0]))-x,h=Math.max(...points.map(p=>p[1]))-y;
   const err=Math.max(Math.abs(s.x-x),Math.abs(s.y-y),Math.abs(s.w-w),Math.abs(s.h-h));
   local.maxGeometryPx=Math.max(local.maxGeometryPx,err);maximum.geometryPx=Math.max(maximum.geometryPx,err);checks++;local.samples++;
  }
 }
 perWidth.push(local);
}
assert.equal(tracks,36);assert.equal(checks,288);
assert.ok(maximum.coefficient<.000001);assert.ok(maximum.translationPx<.001);assert.ok(maximum.opacity<.000001);assert.ok(maximum.geometryPx<.001);
const result={status:'PASS_ANALYTIC_SAMPLED_ORACLE',tracks,samples:checks,model,maximum,perWidth,limitations:['The equation is validated against the same measured track samples; not independent source recovery.','Rounded DOMMatrix strings bound attainable accuracy.','Geometry uses measured ancestor centers and a fixed mobile scale, not a recovered responsive parent layout.','The selected Phase UI is a projected surrogate; this oracle does not claim live UI 3D parity.']};
writeFileSync(process.argv[3],JSON.stringify(result,null,2));console.log(JSON.stringify(result));
