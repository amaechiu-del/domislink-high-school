import {test} from 'node:test';
import assert from 'node:assert/strict';
import {monitorApplications as monitor} from '../scripts/monitor-applications.mjs';
const r={entries:[{id:'stage',domains:['stage.domislink.com']}]};
test('missing evidence remains unverified',()=>{const a=monitor(r,[]).applications[0];assert.equal(a.health,'unverified');assert.equal(a.findings.length,3)});
test('duplicate evidence rejected',()=>assert.throws(()=>monitor(r,[{id:'stage'},{id:'stage'}])));
test('unmatched evidence retained',()=>assert.deepEqual(monitor(r,[{id:'other'}]).unmatchedEvidence,['other']));
test('public exposure flagged without approval',()=>assert.equal(monitor(r,[{id:'stage',exposureComplete:true,exposures:[{hostname:'stage.domislink.com',path:'/',method:'GET',public:true}]}]).applications[0].findings.find(x=>x.key==='stage:exposure').status,'review_required'));
test('monitoring never authorizes mutations',()=>assert.equal(monitor(r,[]).mutationsAuthorized,false));
