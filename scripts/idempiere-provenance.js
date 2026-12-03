#!/usr/bin/env node
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {validateProvenance} from './lib/idempiere-provenance.js';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const errors=validateProvenance(root);
console.log(JSON.stringify({status:errors.length?'blocked':'passed',errors,scope:'source/asset provenance, not a legal opinion or runtime test'}));
process.exitCode=errors.length?1:0;
