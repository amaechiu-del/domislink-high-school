import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {plan} from '../scripts/staging-plan.mjs';
const m=JSON.parse(readFileSync(new URL('../config/manifests/highschool-staging.json',import.meta.url)));
test('manifest targets isolated staging',()=>{
 assert.equal(m.environment,'staging');
 assert.match(m.accountId,/^[a-f0-9]{32}$/);
 assert.match(m.zoneId,/^[a-f0-9]{32}$/);
 assert.equal(m.workers_dev,false);
 assert.equal(m.preview_urls,false);
 assert.equal(m.provisionD1,false);
});
test('bootstrap cannot substitute for full readiness',()=>{
 assert.deepEqual(m.bootstrapBindings,['CACHE']);
 assert.deepEqual(m.requiredBindings,['ASSETS','DB','CACHE']);
 assert.equal(m.state,'BLOCKED_FULL_ACCEPTANCE');
});
test('rollback preserves Worker and Access ordering',()=>{
 assert.equal(m.rollback.deleteWorker,false);
 assert.equal(m.rollback.restorePreviousVerifiedVersion,true);
 assert.equal(m.rollback.detachNewDomainBeforeRemovingAccess,true);
});
test('manifest integrates with existing dry-run planner',()=>{
 const p=plan(m,{accountId:m.accountId,zoneId:m.zoneId,conflict:false,workerExists:true,domainAttached:false,accessVerified:false});
 assert.equal(p.mode,'dry-run');
 assert.deepEqual(p.actions,['configure-and-verify-access','attach-approved-domain','deploy-reviewed-source','run-authenticated-acceptance']);
});
