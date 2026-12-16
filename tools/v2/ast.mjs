import ts from 'typescript';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const isFn=n=>n&&(ts.isArrowFunction(n)||ts.isFunctionExpression(n));
const id=n=>ts.isNumericLiteral(n)&&/^\d+$/.test(n.text)?n.text:null;
const prop=n=>ts.isPropertyAccessExpression(n)?n.name.text:null;
const allowedMethods=new Set(['i','r','s','j','A','l','v','n','a','b','c','e','f','g','h','k','m','o','p','q','t','u','w','x','y','z']);
export function inspect(text){
 const source=ts.createSourceFile('chunk.js',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 const modules=[], registryShapes=[], counts={fetchCalls:0,xmlHttpRequest:0,webSocket:0,jsxCalls:0,dynamicImports:0,methodHints:{GET:0,POST:0,PUT:0,PATCH:0,DELETE:0}};
 const markers={turbopack:false,reactFlight:false,reactDom:false,nextRouter:false};
 function walk(n,owner=null,ctx=null){
  if(ts.isIdentifier(n)){
   if(n.text==='TURBOPACK')markers.turbopack=true;
   if(n.text==='__next_f')markers.reactFlight=true;
   if(n.text==='__REACT_DEVTOOLS_GLOBAL_HOOK__')markers.reactDom=true;
   if(n.text==='__NEXT_ROUTER_BASEPATH')markers.nextRouter=true;
  }
  if(ts.isCallExpression(n)){
   const callee=n.expression;
   if(prop(callee)==='push'&&/\bTURBOPACK\b/.test(callee.expression.getText(source))&&n.arguments.length&&ts.isArrayLiteralExpression(n.arguments[0])){
    const a=n.arguments[0].elements;
    registryShapes.push({elements:a.length,numericIds:a.filter(x=>id(x)!==null).length,factories:a.filter(isFn).length});
    // Turbopack flat registration: one or more numeric module ids followed by factory.
    let pending=[];
    for(const element of a){
     const key=id(element);
     if(key!==null){pending.push(key);continue;}
     if(isFn(element)&&pending.length){
      const m={ids:pending,start:element.getStart(source),end:element.end,operations:[],jsxCalls:0};
      modules.push(m);const param=element.parameters[0]?.name;
      walk(element,m,param&&ts.isIdentifier(param)?param.text:null);pending=[];
     }else pending=[];
    }
    return;
   }
   if(ts.isIdentifier(callee)&&callee.text==='fetch'||prop(callee)==='fetch')counts.fetchCalls++;
   if(callee.kind===ts.SyntaxKind.ImportKeyword)counts.dynamicImports++;
   if(['jsx','jsxs','jsxDEV','createElement'].includes(prop(callee))){
    counts.jsxCalls++;if(owner)owner.jsxCalls++;
   }
   if(owner&&ctx&&ts.isPropertyAccessExpression(callee)&&ts.isIdentifier(callee.expression)&&callee.expression.text===ctx&&allowedMethods.has(callee.name.text)){
    const arg=id(n.arguments[0]??source);
    if(arg!==null)owner.operations.push({op:callee.name.text,target:arg,offset:n.getStart(source)});
   }
  }
  if(ts.isNewExpression(n)&&ts.isIdentifier(n.expression)){
   if(n.expression.text==='XMLHttpRequest')counts.xmlHttpRequest++;
   if(n.expression.text==='WebSocket')counts.webSocket++;
  }
  if(ts.isPropertyAssignment(n)&&(ts.isIdentifier(n.name)||ts.isStringLiteral(n.name))&&n.name.text==='method'&&ts.isStringLiteral(n.initializer)&&Object.hasOwn(counts.methodHints,n.initializer.text))counts.methodHints[n.initializer.text]++;
  ts.forEachChild(n,c=>walk(c,owner,ctx));
 }
 walk(source);
 return {parseErrors:source.parseDiagnostics.length,markers,registryShapes,modules,counts};
}
export function analyze(dir,output){
 const manifest=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
 const chunks=manifest.records.filter(x=>x.local?.endsWith('.js')).map(r=>({url:r.url,sha256:r.sha256,...inspect(readFileSync(join(dir,r.local),'utf8'))}));
 const modules=chunks.flatMap(c=>c.modules.flatMap(m=>m.ids));
 const known=new Set(modules);
 const operations=chunks.flatMap(c=>c.modules.flatMap(m=>m.operations.map(o=>({...o,from:m.ids,resolved:known.has(o.target),chunk:c.url}))));
 const out={status:'HOLD',manifest:{...manifest,records:manifest.records.map(({local,...r})=>r)},chunks,summary:{parsed:chunks.length,parseErrors:chunks.reduce((a,b)=>a+b.parseErrors,0),moduleRegistrations:modules.length,uniqueModuleIds:known.size,operationCandidates:operations.length,resolvedCandidates:operations.filter(o=>o.resolved).length,flightPages:manifest.records.filter(r=>r.flightPushes>0).length,jsxCandidates:chunks.reduce((a,b)=>a+b.counts.jsxCalls,0),fetchCandidates:chunks.reduce((a,b)=>a+b.counts.fetchCalls,0)},operations,limitations:['Static candidates, not verified dependency semantics.','Factory grammar only flat numeric registrations; unknown shapes are retained as counts.','No API endpoints, literals, original source bodies, or credentials emitted.','No runtime execution of production code.']};
 writeFileSync(output,JSON.stringify(out,null,2));console.log(JSON.stringify(out.summary));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)analyze(process.argv[2],process.argv[3]);
