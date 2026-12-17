import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,cpSync,renameSync,existsSync} from 'node:fs';
import {join} from 'node:path';
const dest='apps/next-v34/.work';
if(existsSync(dest)||existsSync('apps/next-v33/.work'))throw Error('Remove generated workspace explicitly');
execFileSync(process.execPath,['tools/v33/prepare.mjs'],{stdio:'inherit'});renameSync('apps/next-v33/.work',dest);
function patch(p,f){const path=join(dest,p),old=readFileSync(path,'utf8'),s=f(old);if(s===old)throw Error('patch failed '+p);writeFileSync(path,s)}
patch('components/ProfileGate.tsx',s=>s.replace("'phase','native'","'phase','native','precision'"));
for(const p of ['app/profiles.css','app/structure.css','app/v32.css','app/native.css'])patch(p,s=>s.replaceAll('html[data-recovery-profile="native"]',':is(html[data-recovery-profile="native"],html[data-recovery-profile="precision"])'));
patch('app/layout.tsx',s=>s.replace("import './native.css';","import './native.css';\nimport './precision.css';"));
cpSync('apps/next-v34/precision.css',join(dest,'app','precision.css'));
cpSync('tools/v34/compare.mjs',join(dest,'tools','v34-compare.mjs'));
cpSync('tools/v34/precision.spec.ts',join(dest,'tests','precision.spec.ts'));
