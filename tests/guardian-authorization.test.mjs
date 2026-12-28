import test from 'node:test';
import assert from 'node:assert/strict';
import {authorizeGuardianConsent as allow} from '../src/guardian-authorization.mjs';
const fixture=()=>({principal:{allowed:true,sub:'guardian',tenantId:'school'},relationship:{verified:true,revokedAt:null,guardianId:'guardian',learnerId:'child',tenantId:'school',verifiedAt:1,expiresAt:100},learner:{id:'child',tenantId:'school',ageGroup:'minor'},course:{tenantId:'school',published:true},now:50});
test('only current verified guardian relationship is accepted',()=>{assert.equal(allow(fixture()),true);for(const patch of [{verified:false},{revokedAt:10},{expiresAt:50},{tenantId:'other'},{guardianId:'stranger'}]){const f=fixture();Object.assign(f.relationship,patch);assert.equal(allow(f),false);}});
test('cross tenant course and learner are rejected',()=>{for(const key of ['course','learner']){const f=fixture();f[key].tenantId='other';assert.equal(allow(f),false);}});
