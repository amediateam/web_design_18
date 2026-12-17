import ts from 'typescript';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
// Static only: parse recognized inline push syntax. Never eval, never emit serialized model data.
export function inspect(html){
 const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)];
 const kinds={},frames=[],refs=[],unknown=[];let parseErrors=0,pushes=0,malformed=0;
 for(const [,body] of scripts){
  if(!body.includes('__next_f'))continue;
  const ast=ts.createSourceFile('inline.js',body,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
  parseErrors+=ast.parseDiagnostics.length;
  function walk(n){
   if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='push'&&/\b__next_f\b/.test(n.expression.expression.getText(ast))){
    pushes++;
    const a=n.arguments[0];
    if(!a||!ts.isArrayLiteralExpression(a)||!ts.isNumericLiteral(a.elements[0]??a)){malformed++;return;}
    const kind=a.elements[0].text;kinds[kind]=(kinds[kind]??0)+1;
    if(kind==='1'&&ts.isStringLiteral(a.elements[1]??a))frames.push(a.elements[1].text);
    else if(!['0','2','3'].includes(kind))unknown.push(kind);
    return;
   }
   ts.forEachChild(n,walk);
  }
  walk(ast);
 }
 // Flight text can split across pushes; only parse complete newline-delimited import rows.
 // Binary/length-prefixed rows are not decoded; no completeness claim.
 let rowCount=0,importRows=0,invalidImports=0;
 for(const line of frames.join('').split('\n')){
  const m=/^([0-9a-f]+):I(.*)$/i.exec(line);if(!m)continue;
  rowCount++;
  try{
   const value=JSON.parse(m[2]);
   if(!Array.isArray(value)||!/^\d+$/.test(String(value[0]))||!Array.isArray(value[1])){invalidImports++;continue;}
   const chunks=value[1].filter(x=>typeof x==='string'&&/^(?:\/_next\/)?static\/chunks\/[A-Za-z0-9_.~/-]+\.js$/.test(x)&&!x.split('/').includes('..'));
   refs.push({row:m[1],moduleId:String(value[0]),chunks:chunks.map(x=>x.replace(/^\/_next\//,'')),asyncFlag:value[3]===1||value[3]===true});importRows++;
  }catch{invalidImports++;}
 }
 return {pushes,kinds,malformed,parseErrors,importRows,invalidImports,rowCount,refs,unknownKinds:[...new Set(unknown)],limitations:['Import records only; no serialized props or export strings published.','Text framing only; binary and length-prefixed records unsupported.','Import reference is not proof of React render ownership.']};
}
export function analyze(dir,output,historical){
 const m=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
 const old=JSON.parse(readFileSync(historical,'utf8'));
 const ids=new Set(old.chunks.flatMap(c=>c.modules.flatMap(x=>x.ids)));
 const routes=m.records.filter(x=>x.local?.endsWith('.html')).map(r=>({url:r.url,sha256:r.sha256,...inspect(readFileSync(join(dir,r.local),'utf8'))}));
 for(const r of routes)for(const x of r.refs)x.inHistoricalRegistry=ids.has(x.moduleId);
 const summary={routes:routes.length,pushes:routes.reduce((a,b)=>a+b.pushes,0),importRows:routes.reduce((a,b)=>a+b.importRows,0),matchedHistorical:routes.reduce((a,b)=>a+b.refs.filter(x=>x.inHistoricalRegistry).length,0),parseErrors:routes.reduce((a,b)=>a+b.parseErrors,0),invalidImports:routes.reduce((a,b)=>a+b.invalidImports,0)};
 writeFileSync(output,JSON.stringify({status:'HOLD',summary,routes,stoppedOnRestriction:m.stoppedOnRestriction,remainingQueue:m.remainingQueue},null,2));console.log(JSON.stringify(summary));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)analyze(process.argv[2],process.argv[3],process.argv[4]);
