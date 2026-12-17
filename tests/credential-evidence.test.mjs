import {test} from 'node:test';
import assert from 'node:assert/strict';
import {credentialEvidence as check} from '../scripts/credential-evidence.mjs';
const accountId='a'.repeat(32),now=Date.parse('2026-12-17T00:00:00Z'),records=['CF_STAGING_TOKEN','ACCESS_CLIENT_ID','ACCESS_CLIENT_SECRET'].map(name=>({name,accountId,environment:'staging',verified:true,checkedAt:'2026-12-17T00:00:00Z',expiresAt:'2027-03-01T00:00:00Z'}));
test('fresh matching metadata passes without mutation authority',()=>{assert.equal(check(records,accountId,now).eligible,true);assert.equal(check(records,accountId,now).mutationsAuthorized,false);});
test('stale or wrong account evidence fails',()=>{assert.equal(check(records,accountId,now+86400001).eligible,false);assert.equal(check(records,'b'.repeat(32),now).eligible,false);});
test('future verification and missing credentials fail',()=>{assert.equal(check(records,accountId,now-1).eligible,false);assert.equal(check(records.slice(1),accountId,now).eligible,false);});
test('credential values rejected',()=>assert.throws(()=>check([{...records[0],secret:'fixture'}],accountId,now)));
