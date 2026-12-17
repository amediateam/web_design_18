import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,cpSync,renameSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {angle,opacity} from './math.mjs';
const root='apps/next-v33',dest=join(root,'.work');
if(existsSync(dest)||existsSync('apps/next-v32/.work'))throw Error('Remove generated workspaces explicitly');
execFileSync(process.execPath,['tools/v32/prepare.mjs'],{stdio:'inherit'});renameSync('apps/next-v32/.work',dest);
function patch(p,f){const path=join(dest,p),old=readFileSync(path,'utf8'),s=f(old);if(s===old)throw Error('patch failed '+p);writeFileSync(path,s)}
patch('components/ProfileGate.tsx',s=>s.replace("'repair','phase'","'repair','phase','native'"));
for(const p of ['app/profiles.css','app/structure.css','app/v32.css'])patch(p,s=>s.replaceAll('html[data-recovery-profile="phase"]',':is(html[data-recovery-profile="phase"],html[data-recovery-profile="native"])'));
patch('app/layout.tsx',s=>s.replace("import './v32.css';","import './v32.css';\nimport './native.css';"));
patch('components/landing/HeroStructure.tsx',s=>s.replace('local placeholders">{Array.from','local placeholders"><div className="v33-orbit">{Array.from').replace('</span></div>)}</div>}','</span></div>)}</div></div>}'));
let css=readFileSync(join(root,'native.css'),'utf8');
css+='\n@media(prefers-reduced-motion:reduce){'+Array.from({length:12},(_,i)=>'html[data-recovery-profile="native"] .v33-orbit .v31-phase-card:nth-child('+(i+1)+'){animation:none!important;transform:translateZ(620px) rotateY('+angle(i/12)+'deg) translateZ(-620px);opacity:'+opacity(i/12)+'}').join('\n')+'}';
writeFileSync(join(dest,'app','native.css'),css);
for(const name of ['math.mjs','compare.mjs'])cpSync('tools/v33/'+name,join(dest,'tools','v33-'+name));
cpSync('tools/v33/native.spec.ts',join(dest,'tests','native.spec.ts'));
const selection=JSON.parse(readFileSync(join(root,'selection.json'),'utf8')).defaultProfile;if(selection!=='phase')throw Error('No unverified promotion');
