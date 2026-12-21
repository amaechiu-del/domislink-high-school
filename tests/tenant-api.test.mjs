import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tenantApi} from '../src/tenant-api.mjs';
const root='https://highschool-staging.domislink.com',url=root+'/api/tenants/school/membership';
const issuer='https://sso-staging.domislink.com',client='domislink-high-school-staging',token='A'.repeat(43);
const config={TENANT_API_ENABLED:'true',SSO_USERINFO_ENABLED:'true',SSO_ISSUER:issuer,SSO_CLIENT_ID:client,SSO_IDENTITY_MODE:'staging-opaque-userinfo-v1'};
const request=(href=url,bearer=token)=>new Request(href,{headers:bearer?{Authorization:'Bearer '+bearer}:{}});
function fixture({active=1,permission='membership:read'}={}){
 const calls=[];
 const env={...config,DB:{prepare(sql){assert.match(sql,/WHERE m.tenant_id=\? AND m.subject=\?/);return {bind(tenant,subject){calls.push([tenant,subject]);return {all:async()=>({success:true,results:tenant==='school'?[{tenant_id:tenant,subject,active,revision:1,permission}]:[]})}}}}}};
 const fetcher=async(href,options)=>{assert.equal(href,issuer+'/oauth/userinfo');assert.equal(options.headers.Authorization,'Bearer '+token);assert.equal(options.redirect,'error');return Response.json({sub:'student',aud:client,tenant:'other',roles:['admin']});};
 return {calls,env,fetcher};
}
test('disabled API fails closed',async()=>assert.equal((await tenantApi(new Request(url),{})).status,503));
test('unknown path not handled',async()=>assert.equal(await tenantApi(new Request(url+'/extra'),{}),null));
test('writes rejected',async()=>assert.equal((await tenantApi(new Request(url,{method:'POST'}),{})).status,405));
test('anonymous or JWT bearer rejected without identity request',async()=>{
 const {env}=fixture();for(const t of [null,'a.b.c'])assert.equal((await tenantApi(request(url,t),env,{fetcher:()=>assert.fail()})).status,401);
});
test('verified central opaque token and local permission allow read',async()=>{
 const {env,fetcher,calls}=fixture();const r=await tenantApi(request(),env,{fetcher});assert.equal(r.status,200);assert.deepEqual(await r.json(),{tenantId:'school',subject:'student'});assert.deepEqual(calls,[['school','student']]);
});
test('wrong audience and revoked token deny before membership',async()=>{
 for(const response of [Response.json({sub:'student',aud:'other'}),new Response('',{status:401})]){
  const {env,calls}=fixture();assert.equal((await tenantApi(request(),env,{fetcher:async()=>response})).status,401);assert.deepEqual(calls,[]);
 }
});
test('active local membership and exact permission enforce tenant isolation',async()=>{
 for(const [opts,path] of [[{active:0},url],[{permission:'other'},url],[{},root+'/api/tenants/other/membership']]){
  const {env,fetcher}=fixture(opts);assert.equal((await tenantApi(request(path),env,{fetcher})).status,403);
 }
});
test('production origin, issuer, legacy mode and disabled opt-in never forward credentials',async()=>{
 for(const [patch,path] of [[{},url.replace(root,'https://highschool.domislink.com')],[{SSO_ISSUER:'https://sso.domislink.com'},url],[{SSO_IDENTITY_MODE:'jwt'},url],[{SSO_USERINFO_ENABLED:'false'},url]]){
  const {env}=fixture();assert.equal((await tenantApi(request(path),{...env,...patch},{fetcher:()=>assert.fail()})).status,503);
 }
});
test('identity or membership service failure is unavailable, not authenticated',async()=>{
 const {env,fetcher}=fixture();assert.equal((await tenantApi(request(),env,{fetcher:async()=>{throw Error('private')}})).status,503);
 assert.equal((await tenantApi(request(),{...env,DB:{prepare(){throw Error('private')}}},{fetcher})).status,503);
});
