import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';

const project=fileURLToPath(new URL('../',import.meta.url));
const sw=readFileSync(join(project,'src/sw.js'),'utf8');
const assets=[...sw.matchAll(/'\.\/(.*?)'/g)].map(match=>'src/'+match[1].split('?')[0]);
for(const asset of assets)assert.ok(existsSync(join(project,asset)),asset);
const temporaryRoot=resolve(tmpdir());
const sandbox=mkdtempSync(join(temporaryRoot,'driving-assets-check-'));
try {
 execFileSync('git',['init','-q',sandbox]);
 // Cloudflare uses gitignore semantics relative to the static assets root.
 writeFileSync(join(sandbox,'.gitignore'),readFileSync(join(project,'.assetsignore')));
 const input=[...assets,'car.png','tests/regression.mjs','.venv/Scripts/python.exe','.local-server.log'].join('\n')+'\n';
 const result=spawnSync('git',['-c','core.excludesFile=NUL','check-ignore','--no-index','--stdin'],{cwd:sandbox,input,encoding:'utf8'});
 assert.ok([0,1].includes(result.status),result.stderr);
 const ignored=new Set(result.stdout.trim().split(/\r?\n/));
 for(const asset of assets)assert.equal(ignored.has(asset),false,`Runtime asset excluded from deployment: ${asset}`);
 for(const file of ['car.png','tests/regression.mjs','.venv/Scripts/python.exe','.local-server.log'])assert.ok(ignored.has(file),file);
 const image=readFileSync(join(project,'src/assets/images/car.png'));
 assert.equal(image.subarray(0,8).toString('hex'),'89504e470d0a1a0a','Vehicle asset must be PNG');
 console.log('PASS: all offline/runtime assets are deployable, vehicle PNG is included, and legacy/development files stay excluded.');
} finally {
 if(dirname(resolve(sandbox))===temporaryRoot && basename(sandbox).startsWith('driving-assets-check-'))rmSync(sandbox,{recursive:true,force:true});
}
