import {test} from 'node:test';
import assert from 'node:assert/strict';
import {collectStaging} from '../scripts/collect-staging-security.mjs';
import {verifyEvidence} from '../scripts/security-evidence-integrity.mjs';
test('signed settings remain incomplete and exclude values',async()=>{const key=Buffer.alloc(32,1);const x=await collectStaging({accountId:'a'.repeat(32),token:'fixture',key},async()=>({status:200,json:async()=>({success:true,errors:[],result:{bindings:[{name:'KEY',type:'secret_text',text:'hidden-value'}]}})}));assert.equal(verifyEvidence(x.payload,x.signature,key,'domislink-high-school-staging'),true);assert.equal(JSON.parse(x.payload).complete,false);assert.deepEqual(JSON.parse(x.payload).evidence,[]);assert.ok(!x.payload.includes('hidden-value'));});
test('failed collection produces no envelope',async()=>assert.rejects(()=>collectStaging({accountId:'a'.repeat(32),token:'fixture',key:Buffer.alloc(32,1)},async()=>({status:403,json:async()=>({success:false})}))));
