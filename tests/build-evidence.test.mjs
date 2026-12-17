import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildEvidence} from '../scripts/build-evidence.mjs';
test('asset evidence binds exact bytes and source',async()=>{const dir=await mkdtemp(join(tmpdir(),'evidence-'));try{await writeFile(join(dir,'a'),'abc');const sha='a'.repeat(40);const e=await buildEvidence(dir,sha);assert.equal(e.sourceSha,sha);assert.equal(e.files[0].sha256,'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');await writeFile(join(dir,'a'),'changed');assert.notEqual((await buildEvidence(dir,sha)).files[0].sha256,e.files[0].sha256);await assert.rejects(buildEvidence(dir,'bad'));}finally{await rm(dir,{recursive:true,force:true})}});
