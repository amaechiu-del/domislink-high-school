import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sealEvidence,verifyEvidence} from '../scripts/security-evidence-integrity.mjs';
const key=Buffer.alloc(32,1),now=Date.parse('2026-12-17T00:00:00Z'),p=JSON.stringify({target:'staging',checkedAt:new Date(now).toISOString()}),s=sealEvidence(p,key);
test('valid evidence passes',()=>assert.equal(verifyEvidence(p,s,key,'staging',now),true));
test('tampering and wrong key rejected',()=>{assert.equal(verifyEvidence(p+' ',s,key,'staging',now),false);assert.equal(verifyEvidence(p,s,Buffer.alloc(32,2),'staging',now),false);});
test('wrong target stale and future evidence rejected',()=>{assert.equal(verifyEvidence(p,s,key,'other',now),false);assert.equal(verifyEvidence(p,s,key,'staging',now+3600001),false);assert.equal(verifyEvidence(p,s,key,'staging',now-1),false);});
