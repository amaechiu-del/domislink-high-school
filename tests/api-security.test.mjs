import {test} from 'node:test';
import assert from 'node:assert/strict';
import {authorizeApi} from '../src/api-security.mjs';
const req=new Request('https://example.com/api',{headers:{authorization:'Bearer a.b.c'}}),route={tenantId:'t',permission:'read'},deps={now:2000000,client:{clientId:'school'},verifyToken:async()=>({signatureVerified:true,iss:'https://sso.domislink.com',aud:'school',sub:'u',iat:1900,exp:2100}),lookupMembership:async()=>({verified:true,active:true,sub:'u',tenantId:'t',permissions:['read']})};
test('verified identity and membership allow access',async()=>assert.equal((await authorizeApi(req,route,deps)).allowed,true));
test('missing bearer and failed verifier denied',async()=>{assert.equal((await authorizeApi(new Request(req.url),route,deps)).status,401);assert.equal((await authorizeApi(req,route,{...deps,verifyToken:async()=>{throw Error('bad');}})).status,401);});
test('cross tenant denied',async()=>assert.equal((await authorizeApi(req,{...route,tenantId:'other'},deps)).status,403));
test('missing dependencies fail closed',async()=>assert.equal((await authorizeApi(req,route,{})).status,503));
