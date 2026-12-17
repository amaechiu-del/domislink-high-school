import {test} from 'node:test';
import assert from 'node:assert/strict';
import {authorizeIdentity as auth} from '../scripts/identity-authorization.mjs';
const now=2000000,c={clientId:'school'},i={signatureVerified:true,iss:'https://sso.domislink.com',aud:'school',sub:'u',iat:1900,exp:2100},m={verified:true,active:true,sub:'u',tenantId:'t',permissions:['read']},r={tenantId:'t',permission:'read'};
test('valid verified claims and membership',()=>assert.equal(auth(i,c,m,r,now).allowed,true));
test('wrong issuer audience or signature denied',()=>{for(const patch of [{iss:'https://other.example'},{aud:'other'},{signatureVerified:false}])assert.equal(auth({...i,...patch},c,m,r,now).status,401);});
test('expired and future claims denied',()=>{for(const patch of [{exp:2000},{iat:2001},{nbf:2001}])assert.equal(auth({...i,...patch},c,m,r,now).status,401);});
test('multiple audiences require authorized party',()=>assert.equal(auth({...i,aud:['school','other']},c,m,r,now).status,401));
test('cross tenant and missing permission denied',()=>{assert.equal(auth(i,c,m,{...r,tenantId:'other'},now).status,403);assert.equal(auth(i,c,m,{...r,permission:'write'},now).status,403);});
