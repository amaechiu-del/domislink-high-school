import test from 'node:test';
import assert from 'node:assert/strict';
import {tenantApi} from '../src/tenant-api.mjs';
const url='https://school.domislink.com/api/tenants/school/enrollment-selection?level=sss1&syllabus=waec';
test('enrollment endpoint disabled without explicit activation',async()=>{
 const env={TENANT_API_ENABLED:'true',DB:{},SSO_CLIENT_ID:'school',SSO_ACCESS_TOKEN_USE:'access'};
 assert.equal((await tenantApi(new Request(url),env)).status,503);
 assert.equal((await tenantApi(new Request(url),{...env,ENROLLMENT_SELECTION_ENABLED:'true'})).status,401);
});
test('enrollment endpoint is read only',async()=>{
 assert.equal((await tenantApi(new Request(url,{method:'POST'}),{})).status,405);
});
