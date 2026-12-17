import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
export function graph(a){
 const ids=new Map(),factories=[],routes=new Map(),edges=new Set();
 for(const r of a.manifest.records.filter(x=>x.kind==='html'))routes.set(r.url,new Set());
 for(const [from,to] of a.manifest.edges)if(routes.has(from))routes.get(from).add(to);
 for(const c of a.chunks)for(const m of c.modules){
  const f={chunk:c.url,ids:m.ids,start:m.start,end:m.end,jsxCalls:m.jsxCalls};
  factories.push(f);
  for(const id of m.ids){if(!ids.has(id))ids.set(id,new Set());ids.get(id).add(c.url);}
 }
 const membership=[...ids].map(([id,assets])=>({id,chunks:[...assets].sort(),directPageMembership:[...routes].filter(([,rs])=>[...assets].some(v=>rs.has(v))).map(([p])=>p).sort()}));
 for(const op of a.operations)for(const from of op.from)edges.add([from,op.op,op.target].join(':'));
 return {status:'HOLD',factories,membership,operationEdges:[...edges].sort(),unresolved:a.operations.filter(x=>!x.resolved),summary:{ids:ids.size,factories:factories.length,duplicates:membership.filter(x=>x.chunks.length>1).length,jsxFactories:factories.filter(x=>x.jsxCalls>0).length,uniqueCandidateEdges:edges.size,routes:routes.size},limitations:['Membership means direct HTML asset reference only, not component ownership or runtime execution.','Module IDs with multiple factories are not deduplicated by body.','Operation labels are candidates, not verified import semantics.']};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const g=graph(JSON.parse(readFileSync(process.argv[2],'utf8')));writeFileSync(process.argv[3],JSON.stringify(g,null,2));console.log(JSON.stringify(g.summary));
}
