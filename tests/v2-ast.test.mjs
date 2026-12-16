import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inspect} from '../tools/v2/ast.mjs';
const baseline=JSON.parse(readFileSync(new URL('../evidence/v2/v1-baseline.json',import.meta.url)));
test('historical counts and route graph',()=>{
 assert.equal(baseline.assets.length,32);assert.equal(Object.keys(baseline.routes).length,24);
 assert.equal(Object.values(baseline.routes).reduce((a,b)=>a+b.length,0),469);
 assert.equal(baseline.assets.filter(x=>x.endsWith('.js')).length,29);
 assert.equal(baseline.common.length,15);
 for(const ids of Object.values(baseline.routes))for(const id of baseline.common)assert.ok(ids.includes(id));
});
test('flat registry and candidate operation',()=>{
 const r=inspect('(globalThis.TURBOPACK ||= []).push(["chunk.js",123,e=>{e.i(456);x.jsx("div",{});},456,e=>{}]);');
 assert.equal(r.parseErrors,0);assert.equal(r.modules.length,2);assert.deepEqual(r.modules[0].ids,['123']);
 assert.equal(r.modules[0].operations[0].target,'456');assert.equal(r.counts.jsxCalls,1);
});
test('aliases and no raw literal disclosure',()=>{
 const r=inspect('self.TURBOPACK.push(["chunk",1,2,e=>{fetch("PRIVATE_FIXTURE",{method:"POST"});e.r(3)}]);');
 assert.deepEqual(r.modules[0].ids,['1','2']);assert.equal(r.counts.fetchCalls,1);
 assert.equal(r.counts.methodHints.POST,1);assert.ok(!JSON.stringify(r).includes('PRIVATE_FIXTURE'));
});
test('ignore unrelated push and report syntax errors',()=>{
 assert.equal(inspect('x.push([1,e=>{}])').modules.length,0);
 assert.ok(inspect('const =').parseErrors>0);
});
test('runtime candidate calls are not actual contracts',()=>{
 const r=inspect('import("./chunk.js");new WebSocket("private");new XMLHttpRequest();');
 assert.equal(r.counts.dynamicImports,1);assert.equal(r.counts.webSocket,1);assert.equal(r.counts.xmlHttpRequest,1);
 assert.ok(!JSON.stringify(r).includes('private'));
});
