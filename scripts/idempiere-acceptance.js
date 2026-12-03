#!/usr/bin/env node
import {readFileSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const data=JSON.parse(readFileSync(join(root,'upstream/idempiere-acceptance.json'),'utf8'));
function requireTestDependencies(){
 const r=spawnSync('python3',[join(root,'scripts/idempiere-test-deps.py'),'--check'],{cwd:root,encoding:'utf8'});
 if(r.stdout)process.stdout.write(r.stdout);
 if(r.stderr)process.stderr.write(r.stderr);
 if(r.status!==0)process.exit(r.status??2);
}
const args=process.argv.slice(2);
if(!args.length||args.includes('--list'))console.log(JSON.stringify(data,null,2));
else if(args[0]==='--run-isolated'){
 requireTestDependencies();
 const check=spawnSync(process.execPath,['scripts/idempiere-provenance.js'],{cwd:root,stdio:'inherit'});
 if(check.status!==0)process.exitCode=check.status??1;
 else {const r=spawnSync(process.execPath,['--test','--test-concurrency=2','tests/fork-install.test.js','tests/idempiere-upstream.test.js','tests/idempiere-target-matrix.test.js','tests/idempiere-closure.test.js','tests/idempiere-test-dependencies.test.js'],{cwd:root,stdio:'inherit'});process.exitCode=r.status===0?0:(r.status??1);}
}else if(args[0]==='--case'){
 const row=data.cases.find(c=>c.id===args[1]);if(!row)throw Error('Unknown exact acceptance ID');
 if(row.duplicate_of.length){console.log(JSON.stringify({id:row.id,status:'duplicate',inherits:row.duplicate_of,gate:row.scope_gate}));process.exitCode=2;}
 else if(row.isolated_test==='semantic-receipt'){
  const path=join(root,'upstream/idempiere-semantic-receipts.json');
  if(!existsSync(path)){console.log(JSON.stringify({id:row.id,status:'blocked',reason:'semantic receipt missing'}));process.exitCode=2;}
  else {const r=JSON.parse(readFileSync(path,'utf8'));const fresh=Object.entries(r.candidate_skill_sha256).every(([rel,hash])=>createHash('sha256').update(readFileSync(join(root,rel))).digest('hex')===hash);
   console.log(JSON.stringify({id:row.id,status:fresh?'historical-isolated-observation':'stale-guidance-receipt',receipt:r.verdicts,gate:row.scope_gate,not_runtime_certification:true}));process.exitCode=fresh?0:2;}
 }else if(row.isolated_test){
  if(row.id==='MUR-A1')requireTestDependencies();
  const r=spawnSync(process.execPath,['--test','--test-name-pattern',row.isolated_test,'tests/idempiere-closure.test.js','tests/idempiere-test-dependencies.test.js'],{cwd:root,stdio:'inherit'});
  console.log(JSON.stringify({id:row.id,status:r.status?'isolated-test-failed':'isolated-subset-only',gate:row.scope_gate,not_full_case_pass:true}));process.exitCode=r.status===0?2:(r.status??1);
 }else {console.log(JSON.stringify({id:row.id,status:'requires-qualification',gate:row.scope_gate,owner:row.owner}));process.exitCode=2;}
}else throw Error('Use --list, --run-isolated or --case <exact-ID>');
