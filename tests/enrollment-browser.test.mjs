import test from 'node:test';
import assert from 'node:assert/strict';
import {enrollmentClient} from '../src/enrollment-browser.mjs';
test('browser client uses same-origin authenticated requests',async()=>{
 let captured;
 const c=enrollmentClient({tenantId:'school',getAccessToken:async()=>'token',fetcher:async(...args)=>{captured=args;return Response.json({created:true});}});
 await c.submit('math');
 assert.equal(captured[0],'/api/tenants/school/enrollments');
 assert.equal(captured[1].headers.Authorization,'Bearer token');
 assert.equal(captured[1].redirect,'error');
 assert.deepEqual(JSON.parse(captured[1].body),{courseId:'math'});
});
test('missing session fails before network request',async()=>{
 const c=enrollmentClient({tenantId:'school',getAccessToken:async()=>null,fetcher:async()=>{throw Error('unexpected network');}});
 await assert.rejects(c.status(),/Sign-in required/);
});
