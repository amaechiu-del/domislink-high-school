import {test} from 'node:test';
import assert from 'node:assert/strict';
import {securityDrift as drift} from '../scripts/security-drift.mjs';
const a={id:'sso',mode:'PUBLIC_WITH_SSO',status:'accepted'},r=applications=>({applications,inventoryComplete:true});
test('unchanged report has no drift',()=>assert.deepEqual(drift(r([a]),r([a])).findings,[]));
test('regression and exposure change flagged',()=>assert.equal(drift(r([a]),r([{...a,mode:'PRIVATE_ACCESS',status:'review_required'}])).findings.length,2));
test('missing application requires reconciliation not deletion',()=>{const x=drift(r([a]),r([]));assert.equal(x.findings[0].action,'reconcile_inventory');assert.equal(x.mutationsAuthorized,false);});
test('new application flagged',()=>assert.equal(drift(r([]),r([a])).findings[0].kind,'new_application'));
test('duplicate records rejected',()=>assert.throws(()=>drift(r([a,a]),r([]))));
