import ts from 'typescript';
import postcss from 'postcss';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {inspect as registry} from '../v2/ast.mjs';
const targets=new Set(['400744','304127']);
const methodNames=new Set(['i','r','A']);
function key(n){return n&&(ts.isIdentifier(n)||ts.isStringLiteral(n)||ts.isNumericLiteral(n))?n.text:null}
export function inspectJS(body,isRuntime=false){
 const ast=ts.createSourceFile('chunk.js',body,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 const r=registry(body);const occurrences=[],definitions=[],hooks={useState:0,useEffect:0,useRef:0,useMemo:0,useCallback:0,useReducer:0,useLayoutEffect:0};
 function walk(n){
  if((ts.isNumericLiteral(n)||ts.isStringLiteral(n))&&targets.has(n.text))occurrences.push({id:n.text,offset:n.getStart(ast),kind:ts.SyntaxKind[n.kind],factoryIds:r.modules.find(m=>m.start<=n.getStart(ast)&&m.end>=n.end)?.ids??[]});
  if(ts.isCallExpression(n)){const k=ts.isPropertyAccessExpression(n.expression)?n.expression.name.text:key(n.expression);if(k&&Object.hasOwn(hooks,k))hooks[k]++;}
  if(isRuntime){
   let k=null,v=null;
   if(ts.isPropertyAssignment(n)||ts.isMethodDeclaration(n)){k=key(n.name);v=ts.isPropertyAssignment(n)?n.initializer:n;}
   if(ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.EqualsToken&&ts.isPropertyAccessExpression(n.left)){k=n.left.name.text;v=n.right;}
   if(methodNames.has(k)&&v){const flags={calls:0,returns:0,awaits:0,propertyReads:0,throws:0};function scan(x){if(ts.isCallExpression(x))flags.calls++;if(ts.isReturnStatement(x))flags.returns++;if(ts.isAwaitExpression(x))flags.awaits++;if(ts.isPropertyAccessExpression(x))flags.propertyReads++;if(ts.isThrowStatement(x))flags.throws++;ts.forEachChild(x,scan)}scan(v);definitions.push({method:k,offset:n.getStart(ast),kind:ts.SyntaxKind[v.kind],...flags});}
  }
  ts.forEachChild(n,walk);
 }
 walk(ast);return {parseErrors:ast.parseDiagnostics.length,occurrences,definitions,hooks,registryIds:[...new Set(r.modules.flatMap(m=>m.ids))],factoryCount:r.modules.length,jsxFactories:r.modules.filter(m=>m.jsxCalls>0).map(m=>({ids:m.ids,jsxCalls:m.jsxCalls,start:m.start,end:m.end}))};
}
const inc=(obj,k)=>{obj[k]=(obj[k]??0)+1};
export function inspectCSS(text){
 const root=postcss.parse(text);let rules=0,declarations=0,customProperties=0,keyframes=0,fontFaces=0;
 const properties={},colors={},dimensions={},media={},motion={};
 root.walkRules(()=>rules++);
 root.walkAtRules(a=>{if(a.name==='keyframes'||a.name==='-webkit-keyframes')keyframes++;if(a.name==='font-face')fontFaces++;if(a.name==='media'){for(const m of a.params.matchAll(/(?:min|max)-(?:width|height)\s*:\s*(\d+(?:\.\d+)?(?:px|rem|em))/g))inc(media,m[0].replace(/\s+/g,''));}});
 root.walkDecls(d=>{declarations++;const p=d.prop.toLowerCase();if(p.startsWith('--'))customProperties++;else if(/^[a-z-]{1,60}$/.test(p))inc(properties,p);
  if(/^(?:color|background(?:-color)?|border(?:-color)?|fill|stroke|--[\w-]+)$/.test(p))for(const m of d.value.matchAll(/#[0-9a-f]{3,8}\b/gi))inc(colors,m[0].toLowerCase());
  if(/^(?:font-size|line-height|border-radius|gap|padding(?:-[a-z]+)?|margin(?:-[a-z]+)?|width|max-width|min-width|height)$/.test(p)&&/^-?\d+(?:\.\d+)?(?:px|rem|em|%)?$/.test(d.value.trim())){dimensions[p]??={};inc(dimensions[p],d.value.trim());}
  if(/^(?:animation|transition)(?:-[a-z-]+)?$/.test(p)){inc(motion,p);for(const m of d.value.matchAll(/\b\d+(?:\.\d+)?m?s\b/g))inc(motion,m[0]);}
 });
 return {rules,declarations,customProperties,keyframes,fontFaces,properties,colors,dimensions,media,motion};
}
export function analyze(dir,out){
 const m=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));const js=[],css=[];
 for(const r of m.records.filter(x=>x.local)){
  const body=readFileSync(join(dir,r.local),'utf8');if(r.local.endsWith('.js'))js.push({url:r.url,sha256:r.sha256,...inspectJS(body,r.url.includes('/turbopack-'))});
  if(r.local.endsWith('.css'))try{css.push({url:r.url,sha256:r.sha256,...inspectCSS(body)})}catch{css.push({url:r.url,sha256:r.sha256,parseError:true})}
 }
 const ids=new Set(js.flatMap(x=>x.registryIds));
 const summary={js:js.length,css:css.length,jsParseErrors:js.reduce((s,x)=>s+x.parseErrors,0),cssParseErrors:css.filter(x=>x.parseError).length,registryIds:ids.size,missingResolved:[...targets].filter(x=>ids.has(x)),targetOccurrences:js.reduce((s,x)=>s+x.occurrences.length,0),runtimeDefinitionCandidates:js.reduce((s,x)=>s+x.definitions.length,0),cssRules:css.reduce((s,x)=>s+(x.rules??0),0),cssDeclarations:css.reduce((s,x)=>s+(x.declarations??0),0),cssKeyframes:css.reduce((s,x)=>s+(x.keyframes??0),0)};
 writeFileSync(out,JSON.stringify({status:'HOLD',summary,stoppedOnRestriction:m.stoppedOnRestriction,remainingQueue:m.remainingQueue,js,css,limitations:['Method definition candidates are not proof of semantics; AST detects unminified hook property names only.','No arbitrary literals, URLs from CSS, source bodies, or serialized props emitted.','Registry grammar inherited from V2, missing IDs may be grammar omissions.']},null,2));console.log(JSON.stringify(summary));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)analyze(process.argv[2],process.argv[3]);
