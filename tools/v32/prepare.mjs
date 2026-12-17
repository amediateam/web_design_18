import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,cpSync,renameSync,mkdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
const root='apps/next-v32',dest=join(root,'.work');
if(existsSync(dest)||existsSync('apps/next-v31/.work'))throw Error('Remove existing generated workspace explicitly');
execFileSync(process.execPath,['tools/v31/prepare.mjs'],{stdio:'inherit'});
renameSync('apps/next-v31/.work',dest);
function patch(p,f){const path=join(dest,p),old=readFileSync(path,'utf8'),s=f(old);if(s===old)throw Error('patch failed '+p);writeFileSync(path,s)}
patch('components/ProfileGate.tsx',s=>s.replace("'geometry','structure'","'geometry','structure','repair','phase'"));
for(const p of ['app/profiles.css','app/structure.css'])patch(p,s=>s.replaceAll('html[data-recovery-profile="structure"]',':is(html[data-recovery-profile="structure"],html[data-recovery-profile="phase"])'));
patch('app/layout.tsx',s=>s.replace("import './structure.css';","import './structure.css';\nimport './v32.css';"));
cpSync(join(root,'v32.css'),join(dest,'app','v32.css'));
cpSync('tools/v32/phase.mjs',join(dest,'tools','phase.mjs'));
cpSync('tools/v32/v32.spec.ts',join(dest,'tests','v32.spec.ts'));
const model=JSON.parse(readFileSync('evidence/v32/model.json','utf8'));
const make=(label,rows)=>{const all=[...rows,[-rows[0][0],rows[0][1],rows[0][2]]];return '@keyframes '+label+'{'+all.map(([x,sx,sy],i)=>(i*100/12).toFixed(5)+'%{transform:translateX('+x+'px) scale('+sx+','+sy+');opacity:'+(i===0||i===12?0:1)+'}').join('')+'}'};
let s=readFileSync(join(dest,'app','v32.css'),'utf8');
s+='\n'+make('v32-mobile',model.mobile)+'\n'+make('v32-desktop',model.desktop);
for(const [mode,rows] of [['mobile',model.mobile],['desktop',model.desktop]]){
 const q=rows.map(([x,sx,sy],i)=>'html[data-recovery-profile="phase"] .v31-phase-card:nth-child('+(i+1)+'){transform:translateX('+x+'px) scale('+sx+','+sy+');opacity:'+(i===0?0:1)+'}').join('\n');
 s+='\n@media(prefers-reduced-motion:reduce) and ('+(mode==='mobile'?'max-width:520px':'min-width:521px')+'){'+q+'}';
}
writeFileSync(join(dest,'app','v32.css'),s);
const selection=JSON.parse(readFileSync(join(root,'selection.json'),'utf8')).defaultProfile;
if(!['baseline','phase'].includes(selection))throw Error('Unexpected selected profile');
if(selection!=='baseline')patch('app/layout.tsx',s=>s.replace('data-recovery-profile="baseline"','data-recovery-profile="'+selection+'"').replace('defaultProfile="baseline"','defaultProfile="'+selection+'"'));
console.log('Generated V3.2 laboratory; selected',selection);
