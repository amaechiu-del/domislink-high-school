import test from 'node:test';
import assert from 'node:assert/strict';
import {plan} from '../scripts/staging-plan.mjs';
const m={worker:'domislink-high-school-staging',hostname:'highschool-staging.domislink.com',environment:'staging',workers_dev:false,preview_urls:false,provisionD1:false,accountId:'a'.repeat(32),zoneId:'b'.repeat(32)};
const o={accountId:'a'.repeat(32),zoneId:'b'.repeat(32),conflict:false,workerExists:true,accessVerified:false,domainAttached:false};
test('Access precedes domain',()=>assert.deepEqual(plan(m,o).actions.slice(0,2),['configure-and-verify-access','attach-approved-domain']));
test('existing protected domain is reused',()=>assert.equal(plan(m,{...o,accessVerified:true,domainAttached:true}).actions[0],'deploy-reviewed-source'));
test('wrong account rejected',()=>assert.throws(()=>plan(m,{...o,accountId:'b'})));
test('production rejected',()=>assert.throws(()=>plan({...m,environment:'production'},o)));
test('D1 hold enforced',()=>assert.throws(()=>plan({...m,provisionD1:true},o)));
test('unprotected existing domain rejected',()=>assert.throws(()=>plan(m,{...o,domainAttached:true})));
test('unknown conflict rejected',()=>assert.throws(()=>plan(m,{...o,conflict:undefined})));

test('missing identifiers rejected',()=>assert.throws(()=>plan({...m,accountId:undefined},{...o,accountId:undefined})));
test('string protection evidence rejected',()=>assert.throws(()=>plan(m,{...o,domainAttached:true,accessVerified:'false'})));
test('unknown domain state rejected',()=>assert.throws(()=>plan(m,{...o,domainAttached:undefined})));
