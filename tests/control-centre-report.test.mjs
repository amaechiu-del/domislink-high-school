import test from 'node:test';
import assert from 'node:assert/strict';
import {controlCentreReport} from '../scripts/control-centre-report.mjs';
const input={inventory:{workers:[],pages:[],domains:[{hostname:'example.domislink.com',kind:'worker',target:'missing'}]},registry:{entries:[],complete:false},evidence:[]};
test('integrates observations and flags missing targets without claiming outage',()=>{
 const r=controlCentreReport(input);
 assert.equal(r.infrastructure.findings.length,1);
 assert.ok(r.incidents.some(i=>i.action==='verify_target'));
 assert.equal(r.accepted,false);assert.equal(r.mutationsAuthorized,false);
 assert.equal(r.security.allEvidenceAccepted,false);
});
test('missing inventory fails closed',()=>assert.throws(()=>controlCentreReport({...input,inventory:{}})));
