import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const r=JSON.parse(readFileSync(process.argv[2],'utf8'));assert.equal(r.acceptance.frames,27);assert.equal(r.acceptance.repeatExact,16);
const rows=[];let count=0,maxResidual=0;
for(const t of r.temporal){const offsets=[];for(const f of t.frames)for(let i=0;i<f.tracks.production.length;i++){
const a=f.tracks.production[i],b=f.tracks.native[i];assert.equal(a.matrix,b.matrix);assert.equal(a.opacity,b.opacity);const q=((f.q-a.delay/a.duration)%1+1)%1,theta=(115-230*q)*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta),scale=t.width<=520?.686:1;
const edges=[-189.5625/2,189.5625/2].map(x=>{const X=c*x-620*s,Z=-s*x+620*(1-c),p=2050/(2050-Z);return {x:X*p,p}}).sort((a,b)=>a.x-b.x);
const l=(b.x-a.x)/(scale*edges[0].p),rr=(b.x+b.w-a.x-a.w)/(scale*edges[1].p);offsets.push(l,rr);count++;maxResidual=Math.max(maxResidual,Math.abs(l+1/64),Math.abs(rr+1/64));}
rows.push({width:t.width,dpr:t.dpr,count:offsets.length,mean:offsets.reduce((a,b)=>a+b,0)/offsets.length,min:Math.min(...offsets),max:Math.max(...offsets)});
}
assert.equal(count,192);assert.ok(maxResidual<.0003);const out={status:'PASS_OFFSET_HYPOTHESIS',samples:count,edgeSamples:count*2,offset:-1/64,maxResidual,rows};writeFileSync(process.argv[3],JSON.stringify(out,null,2));console.log(JSON.stringify(out));
