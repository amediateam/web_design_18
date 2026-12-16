import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const routes=JSON.parse(readFileSync(new URL('../src/config/routes.json',import.meta.url)));
test('24 distinct observed public paths',()=>{assert.equal(routes.length,24);assert.equal(new Set(routes.map(r=>r.path)).size,24);assert.ok(routes.every(r=>r.path.startsWith('/')))});
test('no private application routes inferred',()=>{assert.ok(routes.every(r=>!r.path.startsWith('/dashboard')))});
