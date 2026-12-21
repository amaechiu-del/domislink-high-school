import {test} from 'node:test';
import assert from 'node:assert/strict';
import {acceptance} from '../scripts/staging-acceptance.mjs';
const requiredChecks=["authReadinessObserved","registeredCallbackVerified","issuerVerified","browserLoginVerified","callbackReplayDenied","crossTenantDenied","membershipRevocationVerified","localLogoutVerified","oneLinkRegistrationVerified"];
const m={identityAcceptance:{required:true,requiredChecks},environment:'staging',worker:'w',hostname:'stage.domislink.com',requiredBindings:['ASSETS','DB','CACHE']};
const e={identity:Object.fromEntries(requiredChecks.map(k=>[k,true])),worker:m.worker,hostname:m.hostname,sourceSha:'a'.repeat(40),testedSha:'a'.repeat(40),accessVerified:true,unauthenticatedBlocked:true,workersDevDisabled:true,previewsDisabled:true,healthStatus:200,readyStatus:200,readinessScope:'full',bindings:{ASSETS:true,DB:true,CACHE:true},previousVersion:'7062b5d6-d42e-4bfd-a51a-4ccbb34ecf1e'};
test('complete synthetic evidence passes without production authorization',()=>assert.deepEqual(acceptance(m,e),{accepted:true,failures:[],productionAuthorized:false}));
test('bootstrap cannot pass',()=>assert.equal(acceptance(m,{...e,readinessScope:'bootstrap'}).accepted,false));
test('missing DB blocks',()=>assert.equal(acceptance(m,{...e,bindings:{CACHE:true,ASSETS:true}}).accepted,false));
test('wrong tested revision blocks',()=>assert.equal(acceptance(m,{...e,testedSha:'b'.repeat(40)}).accepted,false));
test('missing protection blocks',()=>assert.equal(acceptance(m,{...e,accessVerified:false}).accepted,false));
test('missing rollback version blocks',()=>assert.equal(acceptance(m,{...e,previousVersion:null}).accepted,false));

test('full bindings cannot substitute for hosted identity and OneLink acceptance',()=>{for(const key of requiredChecks)assert.ok(acceptance(m,{...e,identity:{...e.identity,[key]:false}}).failures.includes('identity'));assert.ok(acceptance({...m,identityAcceptance:undefined},e).failures.includes('identity'));});
