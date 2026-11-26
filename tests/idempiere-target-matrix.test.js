import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('project13 stays distinct from community14 and renderer14 does not certify13',()=>{
 const s=readFileSync(new URL('../skills/idempiere-freemarker-print-template/SKILL.md',import.meta.url),'utf8');
 assert.match(s,/Our project target is iDempiere 13/);assert.match(s,/14 is community development/);assert.match(s,/independently verified renderer revision|explicit backport/);
 const pack=readFileSync(new URL('../skills/idempiere-2pack/SKILL.md',import.meta.url),'utf8');assert.match(pack,/core 13 real/);assert.match(pack,/JSON.*YAML/);
});
test('the installed distribution includes the source lock required by its checker',()=>{
 const p=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));assert.ok(p.files.includes('upstream/idempiere-sources.json'));
});
