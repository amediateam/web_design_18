import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {graph} from './graph.mjs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const [first,repeat,ast]=process.argv.slice(2).map(read);
for(const a of [first,repeat]){
 assert.equal(a.records.length,88);assert.equal(a.edges.length,525);
 assert.equal(a.records.filter(x=>x.kind==='map'&&x.status===404).length,32);
 assert.equal(a.stoppedOnRestriction,false);
}
const historical=first.records.filter(x=>['js','css'].includes(x.kind));
assert.equal(historical.length,32);
for(const r of historical)for(const b of [repeat,ast.manifest])assert.equal(b.records.find(x=>x.url===r.url)?.sha256,r.sha256);
assert.equal(new Set(first.edges.filter(x=>!x.from.includes('/_next/')).map(x=>x.from+' '+x.to)).size,469);
assert.equal(ast.summary.parsed,30);assert.equal(ast.summary.parseErrors,0);
assert.equal(ast.summary.uniqueModuleIds,407);assert.equal(ast.summary.moduleRegistrations,677);
assert.equal(ast.summary.operationCandidates,1205);assert.equal(ast.summary.resolvedCandidates,1203);
assert.equal(ast.summary.flightPages,24);assert.equal(ast.manifest.records.reduce((n,r)=>n+(r.flightPushes??0),0),1668);
const g=graph(ast);assert.equal(g.summary.factories,625);assert.equal(g.summary.duplicates,79);
assert.deepEqual(g.unresolved.map(x=>x.target).sort(),['304127','400744']);
console.log('Historical artifact assertions PASS',JSON.stringify(g.summary));
