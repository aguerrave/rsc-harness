import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
const root=resolve(import.meta.dirname,'..');
const helper=join(root,'scripts/idempiere-test-deps.py');
const lock=JSON.parse(readFileSync(join(root,'upstream/idempiere-test-dependencies.json'),'utf8'));
const expected=lock.dependencies.freemarker;
function temporary(t){const p=mkdtempSync(join(tmpdir(),'rsc-test-cache-'));t.after(()=>rmSync(p,{recursive:true,force:true}));return p;}
function invoke(config,runner=false){return spawnSync(runner?process.execPath:'python3',runner?['scripts/idempiere-acceptance.js','--run-isolated']:[helper,'--check'],{cwd:root,encoding:'utf8',env:{...process.env,...(config?{RSC_IDEMPIERE_TEST_CONFIG:config}:{})}});}
test('declared central cache resolves the pinned version/hash with no workspace-local JAR',()=>{
 const r=invoke();assert.equal(r.status,0,r.stdout+r.stderr);
 const data=JSON.parse(r.stdout);assert.equal(data.network_used,false);
 assert.equal(data.dependencies.freemarker.sha256,expected.sha256);
 assert.equal(data.dependencies.freemarker.version,expected.version);
 assert.ok(!data.dependencies.freemarker.path.startsWith(root+'/'));
});
test('explicit missing configuration fails2 without silent private fallback',t=>{
 const r=invoke(join(temporary(t),'absent.json'));assert.equal(r.status,2);assert.equal(JSON.parse(r.stdout).status,'blocked');
});
test('missing cached artifact fails2 before Java or model execution',t=>{
 const p=temporary(t),config=join(p,'config.json');writeFileSync(config,JSON.stringify({schema_version:1,cache_root:p}));
 const r=invoke(config);assert.equal(r.status,2);assert.equal(JSON.parse(r.stdout).status,'blocked');
});
test('corrupt JAR and attempted config hash override cannot bypass repository pin',t=>{
 const p=temporary(t),jar=join(p,expected.relative_path),config=join(p,'config.json');
 mkdirSync(dirname(jar),{recursive:true});writeFileSync(jar,'corrupt');
 writeFileSync(config,JSON.stringify({schema_version:1,cache_root:p,dependencies:{freemarker:{sha256:'0'.repeat(64)}}}));
 const r=invoke(config);assert.equal(r.status,2);assert.match(JSON.parse(r.stdout).reason,/integrity mismatch/);
});
test('independent acceptance runner rejects missing dependency before starting its suite',t=>{
 const r=invoke(join(temporary(t),'absent.json'),true);assert.equal(r.status,2);assert.equal(JSON.parse(r.stdout).status,'blocked');assert.ok(!r.stdout.includes('TAP version'));
});
