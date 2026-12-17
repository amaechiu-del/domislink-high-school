import {test} from 'node:test';
import assert from 'node:assert/strict';
import {authorizeApi as auth} from '../scripts/api-security-gateway.mjs';
const now=2000000,req=(path='/api/lessons',token='fixture')=>new Request('https://highschool.domislink.com'+path,{headers:token?{authorization:'Bearer '+token}:{}});
const config={routes:[{path:'/api/lessons',method:'GET',tenantId:'school',permission:'read'}],client:{clientId:'school-app'},verifyToken:async()=>({signatureVerified:true,iss:'https://sso.domislink.com',aud:'school-app',sub:'u',iat:1900,exp:2100}),lookupMembership:async()=>({verified:true,active:true,sub:'u',tenantId:'school',permissions:['read']})};
test('trusted adapters authorize registered route',async()=>assert.equal((await auth(req(),config,now)).allowed,true));
test('unknown route and missing token rejected',async()=>{assert.equal((await auth(req('/api/admin'),config,now)).status,404);assert.equal((await auth(req('/api/lessons',''),config,now)).status,401);});
test('cross tenant membership rejected',async()=>assert.equal((await auth(req(),{...config,lookupMembership:async()=>({verified:true,active:true,sub:'u',tenantId:'other',permissions:['read']})},now)).status,403));
test('failed verifier and unavailable membership fail closed',async()=>{assert.equal((await auth(req(),{...config,verifyToken:async()=>{throw Error();}},now)).status,401);assert.equal((await auth(req(),{...config,lookupMembership:async()=>{throw Error();}},now)).status,503);});
