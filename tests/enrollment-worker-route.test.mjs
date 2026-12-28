import test from 'node:test';
import assert from 'node:assert/strict';
import {tenantApi} from '../src/tenant-api.mjs';
const url='https://school.domislink.com/api/tenants/school/enrollments';
test('submission route rejects DELETE and disabled activation',async()=>{
 assert.equal((await tenantApi(new Request(url,{method:'DELETE'}),{})).status,405);
 assert.equal((await tenantApi(new Request(url,{method:'POST'}),{})).status,503);
});
test('enabled route still requires verified identity',async()=>{
 const env={TENANT_API_ENABLED:'true',ENROLLMENT_SUBMISSION_ENABLED:'true',DB:{},SSO_CLIENT_ID:'school',SSO_ACCESS_TOKEN_USE:'access'};
 assert.equal((await tenantApi(new Request(url,{method:'POST'}),env)).status,401);
 assert.equal((await tenantApi(new Request(url),env)).status,401);
});
