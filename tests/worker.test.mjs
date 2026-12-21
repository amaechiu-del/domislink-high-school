import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.mjs';
test('health returns service status',async()=>{const r=await worker.fetch(new Request('https://example.test/health'),{});assert.equal(r.status,200);assert.equal((await r.json()).status,'ok');});
test('unknown API fails closed',async()=>{assert.equal((await worker.fetch(new Request('https://example.test/api/students'),{})).status,404);});
test('static frontend delegated',async()=>{const r=await worker.fetch(new Request('https://example.test/'),{ASSETS:{fetch:()=>new Response('frontend')}});assert.equal(await r.text(),'frontend');});
test('health rejects writes',async()=>{assert.equal((await worker.fetch(new Request('https://example.test/health',{method:'POST'}),{})).status,405);});
test('missing DB remains degraded with assets and KV',async()=>{const r=await worker.fetch(new Request('https://example.test/ready'),{ASSETS:{fetch(){}},CACHE:{get:async()=>null}});assert.equal(r.status,503);assert.deepEqual((await r.json()).failures,['DB']);});
test('all mandatory bindings missing',async()=>{const r=await worker.fetch(new Request('https://example.test/ready'),{});assert.equal(r.status,503);assert.deepEqual((await r.json()).failures,['ASSETS','DB','CACHE']);});
test('healthy mock bindings return ready',async()=>{const r=await worker.fetch(new Request('https://example.test/ready'),{ASSETS:{fetch(){}},CACHE:{get:async()=>null},DB:{prepare:()=>({first:async()=>({ok:1})})}});assert.equal(r.status,200);});
test('KV failure is degraded',async()=>{const r=await worker.fetch(new Request('https://example.test/ready'),{ASSETS:{fetch(){}},CACHE:{get:async()=>{throw Error('unavailable')}},DB:{prepare:()=>({first:async()=>({ok:1})})}});assert.equal(r.status,503);assert.deepEqual((await r.json()).failures,['CACHE']);});

test('tenant route remains disabled without configuration',async()=>{const r=await worker.fetch(new Request('https://example.test/api/tenants/school/membership'),{});assert.equal(r.status,503);assert.equal(r.headers.get('cache-control'),'no-store');});
test('configured tenant route denies anonymous requests',async()=>{const r=await worker.fetch(new Request('https://highschool-staging.domislink.com/api/tenants/school/membership'),{TENANT_API_ENABLED:'true',DB:{},SSO_CLIENT_ID:'domislink-high-school-staging',SSO_ISSUER:'https://sso-staging.domislink.com',SSO_IDENTITY_MODE:'staging-opaque-userinfo-v1',SSO_USERINFO_ENABLED:'true'});assert.equal(r.status,401);});
