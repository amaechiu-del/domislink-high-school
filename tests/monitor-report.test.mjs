import {test} from 'node:test';
import assert from 'node:assert/strict';
import {monitoringReport} from '../scripts/monitor-report.mjs';
test('incomplete inventory remains incomplete and missing evidence is counted',()=>{
 const r=monitoringReport({complete:false,entries:[{id:'a',domains:[]},{id:'b',domains:[]}]},[],[],0);
 assert.deepEqual(r.counts,{unverified:2});assert.equal(r.findings.length,6);assert.equal(r.inventoryComplete,false);assert.equal(r.mutationsAuthorized,false);
});
