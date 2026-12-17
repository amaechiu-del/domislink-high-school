import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tenantApi} from '../src/tenant-api.mjs';
const url='https://example.test/api/tenants/school/membership';
test('disabled API fails closed',async()=>assert.equal((await tenantApi(new Request(url),{})).status,503));
test('unknown path not handled',async()=>assert.equal(await tenantApi(new Request(url+'/extra'),{}),null));
test('writes rejected',async()=>assert.equal((await tenantApi(new Request(url,{method:'POST'}),{})).status,405));
test('enabled API still requires bearer token',async()=>assert.equal((await tenantApi(new Request(url),{TENANT_API_ENABLED:'true',DB:{},SSO_CLIENT_ID:'school',SSO_ACCESS_TOKEN_USE:'access'})).status,401));
