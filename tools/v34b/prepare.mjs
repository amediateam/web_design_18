import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,cpSync,renameSync,existsSync} from 'node:fs';
import {join} from 'node:path';
const dest='apps/next-v34b/.work';
if(existsSync(dest)||existsSync('apps/next-v34/.work'))throw Error('Remove generated workspace explicitly');
execFileSync(process.execPath,['tools/v34/prepare.mjs'],{stdio:'inherit'});renameSync('apps/next-v34/.work',dest);
function patch(p,f){const path=join(dest,p),old=readFileSync(path,'utf8'),s=f(old);if(s===old)throw Error('patch failed '+p);writeFileSync(path,s)}
patch('components/ProfileGate.tsx',s=>s.replace("'native','precision'","'native','precision','centered','aligned'"));
for(const p of ['app/profiles.css','app/structure.css','app/v32.css','app/native.css'])patch(p,s=>s.replaceAll('html[data-recovery-profile="native"]',':is(html[data-recovery-profile="native"],html[data-recovery-profile="centered"],html[data-recovery-profile="aligned"])'));
patch('app/layout.tsx',s=>s.replace("import './precision.css';","import './precision.css';\nimport './centered.css';"));
cpSync('apps/next-v34b/centered.css',join(dest,'app','centered.css'));
cpSync('tools/v34b/compare.mjs',join(dest,'tools','v34b-compare.mjs'));
cpSync('tools/v34b/centered.spec.ts',join(dest,'tests','centered.spec.ts'));
// Preserve the original failed trial in its own source and CI. In this new workspace assert the measured rejected behavior, not success of the rejected correction.
patch('tests/precision.spec.ts',s=>s.replace("precision versus native layout offset before transform","rejected calc reproduces measured two-tick offset").replace("toBeCloseTo(1/64,4)","toBeCloseTo(2/64,4)"));
