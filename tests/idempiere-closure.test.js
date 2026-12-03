import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,cpSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {writeSkill} from '../targets/cursor.js';
const root=resolve(import.meta.dirname,'..');
function temporary(t){const p=mkdtempSync(join(tmpdir(),'idempiere-closure-'));t.after(()=>rmSync(p,{recursive:true,force:true}));return p;}
test('Cursor retains semantic metadata and resolves own assets/references from project root',t=>{
 const p=temporary(t),id='idempiere-integration-test',src=join(p,'.rsc/skills',id),out=join(p,'.cursor/rules',id+'.mdc');
 mkdirSync(dirname(src),{recursive:true});cpSync(join(root,'skills',id),src,{recursive:true});writeSkill(id,src,out);
 const text=readFileSync(out,'utf8');assert.match(text,/description:.*GardenWorld/);
 assert.match(text,/\.rsc\/skills\/idempiere-integration-test\/assets\/MyTestCase.java.template/);
 for(const m of text.matchAll(/\x60(\.rsc\/skills\/[^\x60\s]+)\x60/g))assert.ok(existsSync(join(p,m[1])),m[1]);
 assert.ok(!text.includes(String.fromCharCode(96)+'assets/'));assert.match(text,/Provenance/);
});
test('README renderer blocks active links, preserves code literally and balances blocks offline',t=>{
 const p=temporary(t),src=join(root,'skills/idempiere-jenkinsfile-developer/assets/generate_readme.py.template');
 const fence=String.fromCharCode(96).repeat(3);
 const markdown='# Fixture\n\n'+fence+'html\n**literal** <script>alert(1)</script>\n'+fence+'\n\n[bad](javascript:alert%281%29)\n\n[encoded](java&#115;cript:alert%281%29)\n\n[good](https://example.org/a?q=1&x=2)\n\n<script>evil()</script>\n\n- one\n\n| Head | Other |\n| --- | --- |\n| value | two |\n';
 writeFileSync(join(p,'README.md'),markdown);execFileSync('python3',[src],{cwd:p});
 const html=readFileSync(join(p,'readme.html'),'utf8');
 assert.ok(!/href=["'](?:javascript|data|vbscript):/i.test(html));assert.ok(!html.includes('<script>'));assert.ok(!html.includes('fonts.googleapis.com'));
 const code=html.match(/<pre><code>([\s\S]*?)<\/code><\/pre>/)?.[1]||'';
 assert.match(code,/\*\*literal\*\*/);assert.ok(!code.includes('<strong>'));assert.match(html,/rel="noopener noreferrer"/);
 for(const tag of ['ul','table','pre'])assert.equal((html.match(new RegExp('<'+tag+'>','g'))||[]).length,(html.match(new RegExp('</'+tag+'>','g'))||[]).length,tag);
});
test('derivatives have per-file provenance and complete distributable licenses',()=>{
 const prov=JSON.parse(readFileSync(join(root,'upstream/idempiere-provenance.json'),'utf8'));
 assert.equal(prov.source_policy['hengsin-skills'],'reference-only-no-copy');assert.equal(prov.assets.length,5);
 for(const a of prov.assets){assert.ok(existsSync(join(root,a.path)));assert.match(a.license,/MIT|GPL/);assert.ok(a.origin.length);}
 const mit=readFileSync(join(root,'skills/idempiere-jenkinsfile-developer/references/LICENSE-Carlo-MIT.txt'),'utf8');
 assert.match(mit,/Copyright.*Carlo González/);assert.match(mit,/Permission is hereby granted/);
 assert.match(readFileSync(join(root,'licenses/GPL-2.0.txt'),'utf8'),/GNU GENERAL PUBLIC LICENSE/);
 for(const id of ['idempiere-integration-test','idempiere-jasper-report-bundle','idempiere-osgi-framework-listener']){
  assert.match(readFileSync(join(root,'skills',id,'references/LICENSE-GPL-2.0.txt'),'utf8'),/GNU GENERAL PUBLIC LICENSE/);
  assert.match(readFileSync(join(root,'skills',id,'SKILL.md'),'utf8'),/## Provenance/);
 }
 assert.match(readFileSync(join(root,'skills/idempiere-jenkinsfile-developer/assets/generate_readme.py.template'),'utf8'),/Permission is hereby granted/);
 assert.match(JSON.parse(readFileSync(join(root,'package.json'),'utf8')).license,/GPL/);
});
test('watch paths detect licenses, original lineage, parent build and transaction runtime changes',t=>{
 const p=temporary(t),lock=JSON.parse(readFileSync(join(root,'upstream/idempiere-sources.json'),'utf8'));
 const checks=[['idempiere-core','org.adempiere.base/src/org/compiere/db/CConnection.java'],['idempiere-core','LICENSE.md'],['idempiere-core-release-13','org.idempiere.test/src/org/idempiere/test/AbstractTestCase.java'],['hengsin-examples','parent-repository-pom.xml'],['hengsin-examples','SKILL.md'],['carl0gonzalez-skills','idempiere-12/jenkinsfile-developer/SKILL.md'],['carl0gonzalez-skills','docs/SOURCES.md'],['carl0gonzalez-skills','LICENSE']];
 const git=(...a)=>execFileSync('git',a,{cwd:p,encoding:'utf8'}).trim();
 git('init','-q');git('config','user.name','Synthetic Test');git('config','user.email','test@example.invalid');writeFileSync(join(p,'baseline'),'fixture');git('add','.');git('commit','-qm','baseline');const base=git('rev-parse','HEAD');
 for(const [,f]of checks){mkdirSync(dirname(join(p,f)),{recursive:true});writeFileSync(join(p,f),'synthetic change');}git('add','.');git('commit','-qm','source changes');
 for(const [id,f]of checks)assert.ok(git('diff','--name-only',base,'HEAD','--',...lock.sources.find(s=>s.id===id).paths).split('\n').includes(f),id+':'+f);
});
test('Jenkins selects actual target; default JUnit does not complete an incomplete order',()=>{
 const j=readFileSync(join(root,'skills/idempiere-jenkinsfile-developer/SKILL.md'),'utf8');assert.ok(!j.includes("git branch: '12.0'"));assert.match(j,/IDEMPIERE_TARGET_PLATFORM_BRANCH/);
 const a=readFileSync(join(root,'skills/idempiere-integration-test/assets/MyTestCase.java.template'),'utf8');assert.ok(!a.includes('new MOrder('));assert.match(a,/JOE_BLOCK/);
 assert.match(readFileSync(join(root,'skills/idempiere-integration-test/SKILL.md'),'utf8'),/complete fixture|fixture completo/);
});

test('Java17 executes listener readiness and context template negatives with explicit API doubles',()=>{
 const r=JSON.parse(execFileSync('python3',[join(root,'tests/fixtures/idempiere/template_semantics.py')],{encoding:'utf8'}));
 assert.equal(r.status,'passed');assert.ok(r.semantic_assertions>=12);assert.equal(r.real_osgi_ds_or_erp,false);
});

test('FreeMarker template actually renders synthetic totals/escaping/empty/missing/invalid cases', {},()=>{
 const r=JSON.parse(execFileSync('python3',[join(root,'tests/fixtures/idempiere/test_freemarker.py')],{encoding:'utf8'}));
 assert.equal(r.status,'passed');assert.equal(r.cases,4);assert.equal(r.erp_renderer_executed,false);
});

test('provenance validator fails closed on unlicensed, unwatched or unreviewed derivatives',async()=>{
 const {validateProvenance}=await import('../scripts/lib/idempiere-provenance.js');
 assert.deepEqual(validateProvenance(root),[]);
 const data=JSON.parse(readFileSync(join(root,'upstream/idempiere-provenance.json'),'utf8'));
 const lock=JSON.parse(readFileSync(join(root,'upstream/idempiere-sources.json'),'utf8'));
 const bad=structuredClone(data);const source=lock.sources.find(s=>s.id==='hengsin-skills');
 bad.assets[0].origin=[{repository:source.repo,commit:source.pinned,path:'idempiere-annotation-process/SKILL.md'}];
 assert.ok(validateProvenance(root,bad).some(e=>e.includes('unlicensed')));
 const moved=structuredClone(data);moved.assets[0].origin[0].commit='0'.repeat(40);
 assert.ok(validateProvenance(root,moved).some(e=>e.includes('unreviewed')));
 const escaped=structuredClone(data);escaped.assets[0].path='../secret';
 assert.ok(validateProvenance(root,escaped).some(e=>e.includes('unsafe')));
});

test('all ten Cursor rules resolve every local asset and license reference after actual conversion',t=>{
 const project=temporary(t);const ids=JSON.parse(readFileSync(join(root,'upstream/idempiere-sources.json'),'utf8')).sources.flatMap(s=>s.tracks);
 const all=['idempiere-implementation','idempiere-deployment',...new Set(ids)];let resources=0;
 for(const id of new Set(all)){
  const src=join(project,'.rsc/skills',id);mkdirSync(dirname(src),{recursive:true});cpSync(join(root,'skills',id),src,{recursive:true});
  const out=join(project,'.cursor/rules',id+'.mdc');writeSkill(id,src,out);const converted=readFileSync(out,'utf8');
  for(const m of converted.matchAll(/\x60(\.rsc\/skills\/[^\x60\s]+)\x60/g)){assert.ok(existsSync(join(project,m[1])),m[1]);resources++;}
  assert.ok(!/\x60(?:assets|references)\//.test(converted),id);
 }
 assert.equal(new Set(all).size,10);assert.ok(resources>=10,'templates plus provenance and full licenses');
});

test('Jenkins shell example preserves spaces and rejects an unset PLUGIN_NAME before builder execution',t=>{
 const p=temporary(t);writeFileSync(join(p,'plugin-builder'),'#!/bin/sh\nprintf \'%s\\n\' "$#" "$1" "$2"\n',{mode:0o700});
 const skill=readFileSync(join(root,'skills/idempiere-jenkinsfile-developer/SKILL.md'),'utf8');
 const command=skill.match(/sh '([^']*plugin-builder[^']*)'/)[1];
 const result=execFileSync('bash',['-c',command],{cwd:p,env:{...process.env,PLUGIN_NAME:'synthetic plugin'},encoding:'utf8'});
 assert.equal(result.trim(),'2\nbuild\n../synthetic plugin');
 const env={...process.env};delete env.PLUGIN_NAME;
 assert.throws(()=>execFileSync('bash',['-c',command],{cwd:p,env,stdio:'pipe'}));
});
test('acceptance inventory has23exact IDs, eight explicit aliases and fail-closed scope gates',()=>{
 const inventory=JSON.parse(readFileSync(join(root,'upstream/idempiere-acceptance.json'),'utf8'));
 assert.equal(inventory.cases.length,23);assert.equal(new Set(inventory.cases.map(x=>x.id)).size,23);
 assert.equal(inventory.cases.filter(x=>x.duplicate_of.length).length,8);
 assert.equal(inventory.target13_java,17);assert.equal(inventory.java17_is_not_a_blocker,true);
 assert.throws(()=>execFileSync(process.execPath,['scripts/idempiere-acceptance.js','--case','R13-A1'],{cwd:root,stdio:'pipe'}),e=>e.status===2);
});
