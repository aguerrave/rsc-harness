import {readFileSync,existsSync} from 'node:fs';
import {join,isAbsolute} from 'node:path';
export function validateProvenance(root, supplied) {
 const lock=JSON.parse(readFileSync(join(root,'upstream/idempiere-sources.json'),'utf8'));
 const data=supplied||JSON.parse(readFileSync(join(root,'upstream/idempiere-provenance.json'),'utf8'));
 const errors=[];
 for(const asset of data.assets){
  if(isAbsolute(asset.path)||asset.path.split('/').includes('..')){errors.push('unsafe asset path');continue;}
  if(!existsSync(join(root,asset.path))){errors.push('missing asset '+asset.path);continue;}
  const skill=asset.path.split('/')[1];
  for(const origin of asset.origin){
   const source=lock.sources.find(s=>s.repo===origin.repository);
   if(source){
    if(source.license===null)errors.push('unlicensed derivative '+asset.path);
    if(origin.commit!==source.pinned)errors.push('unreviewed source commit '+asset.path);
    if(!source.paths.some(p=>p==='.'||p===origin.path||origin.path.startsWith(p.replace(/\/$/,'')+'/')))errors.push('unwatched origin '+asset.path);
   }else if(origin.repository!=='https://github.com/aguerrave/rsc-harness')errors.push('unknown origin '+asset.path);
  }
  if(asset.license.startsWith('GPL')){
   const text=readFileSync(join(root,asset.path),'utf8');
   if(!text.includes('GNU General Public License'))errors.push('missing GPL grant '+asset.path);
   if(!existsSync(join(root,'skills',skill,'references/LICENSE-GPL-2.0.txt')))errors.push('missing distributed GPL '+asset.path);
  }
  if(asset.path.endsWith('.py.template')&&!readFileSync(join(root,asset.path),'utf8').includes('Permission is hereby granted'))errors.push('missing MIT permission '+asset.path);
 }
 return errors;
}
