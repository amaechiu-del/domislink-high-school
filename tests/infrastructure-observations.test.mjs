import test from 'node:test';
import assert from 'node:assert/strict';
import {reconcileObservations} from '../scripts/infrastructure-observations.mjs';
test('counts observed resources and reports absent target without certifying outage',()=>{
 const r=reconcileObservations({workers:[{name:'worker'}],pages:[{name:'site'}],domains:[{hostname:'a.domislink.com',kind:'pages',target:'missing'},{hostname:'b.domislink.com',kind:'worker',target:'worker'}]});
 assert.deepEqual(r.counts,{workers:1,pages:1,domains:2});
 assert.equal(r.findings.length,1);assert.equal(r.findings[0].kind,'target_not_in_inventory');assert.equal(r.liveVerified,false);assert.equal(r.mutationsAuthorized,false);
});
test('rejects duplicate inventory',()=>assert.throws(()=>reconcileObservations({workers:[{name:'a'},{name:'a'}],pages:[],domains:[]})));
test('rejects missing inventory',()=>assert.throws(()=>reconcileObservations({workers:[],pages:[]})));
