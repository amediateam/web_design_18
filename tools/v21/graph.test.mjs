import {test} from 'node:test';
import assert from 'node:assert/strict';
import {graph} from './graph.mjs';
import {inspect} from './flight.mjs';
test('membership does not imply execution; duplicates preserved',()=>{
 const x=graph({manifest:{records:[{kind:'html',url:'p'}],edges:[['p','a']]},chunks:[{url:'a',modules:[{ids:['1'],start:0,end:5,jsxCalls:1}]},{url:'b',modules:[{ids:['1'],start:0,end:8,jsxCalls:0}]}],operations:[]});
 assert.equal(x.summary.duplicates,1);assert.equal(x.summary.factories,2);assert.deepEqual(x.membership[0].directPageMembership,['p']);
});
test('split Flight text frames, no prop or export leakage',()=>{
 const a='a:I[123,["static/chunks/a.js"],"PRIVATE_EXPORT",1]\n';
 const h='<script>self.__next_f.push([0]);self.__next_f.push([1,'+JSON.stringify(a.slice(0,11))+']);self.__next_f.push([1,'+JSON.stringify(a.slice(11))+']);</script>';
 const r=inspect(h);assert.equal(r.pushes,3);assert.equal(r.importRows,1);assert.equal(r.refs[0].moduleId,'123');assert.ok(r.refs[0].asyncFlag);assert.ok(!JSON.stringify(r).includes('PRIVATE_EXPORT'));
});
test('unknown and malformed frames do not execute',()=>{
 const r=inspect('<script>self.__next_f.push([99,"PRIVATE"]);self.__next_f.push(foo());</script>');
 assert.equal(r.malformed,1);assert.deepEqual(r.unknownKinds,['99']);assert.ok(!JSON.stringify(r).includes('PRIVATE'));
});
test('invalid import row is not a valid reference',()=>{
 const r=inspect('<script>self.__next_f.push([1,"a:Iinvalid\\n"]);</script>');
 assert.equal(r.invalidImports,1);assert.equal(r.importRows,0);
});
