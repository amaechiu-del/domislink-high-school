import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildEvidence} from '../scripts/build-evidence.mjs';
import {verifyBuildEvidence as verify} from '../scripts/verify-build-evidence.mjs';
test('verify exact artifact and reject changes, additions and wrong source',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'verify-'));const sha='a'.repeat(40);
 try{await writeFile(join(dir,'a'),'abc');const e=await buildEvidence(dir,sha);
 assert.equal((await verify(dir,e,sha)).deploymentAuthorized,false);
 await assert.rejects(verify(dir,e,'b'.repeat(40)));
 await writeFile(join(dir,'a'),'xyz');await assert.rejects(verify(dir,e,sha));
 await writeFile(join(dir,'a'),'abc');await writeFile(join(dir,'b'),'extra');await assert.rejects(verify(dir,e,sha));
 }finally{await rm(dir,{recursive:true,force:true});}
});
