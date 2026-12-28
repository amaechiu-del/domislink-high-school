import test from 'node:test';
import assert from 'node:assert/strict';
import {submitEnrollment} from '../src/enrollment-submission.mjs';
const proposal={tenantId:'school',learnerId:'student',courseId:'math',state:'eligible-pending-confirmation'};
const req=body=>new Request('https://school.domislink.com/enrollment',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
const run=(body,overrides={})=>submitEnrollment(req(body),{tenantId:'school',authorize:async()=>({allowed:true,tenantId:'school',sub:'student'}),evaluate:async()=>({proposal,ageGroup:'adult'}),db:{prepare:()=>({bind:()=>({run:async()=>({success:true,meta:{changes:1}})})})},now:50,...overrides});
test('submission rejects untrusted fields and oversized payload',async()=>{
 assert.equal((await run({courseId:'math',ageGroup:'adult'})).status,400);
 assert.equal((await run({courseId:'x'.repeat(3000)})).status,413);
});
test('submission rejects unauthorized or mismatched identity',async()=>{
 assert.equal((await run({courseId:'math'},{authorize:async()=>({allowed:false,status:401})})).status,401);
 assert.equal((await run({courseId:'math'},{evaluate:async()=>({proposal:{...proposal,learnerId:'other'},ageGroup:'adult'})})).status,403);
});
test('eligible submission returns pending state',async()=>{
 const response=await run({courseId:'math'});
 assert.equal(response.status,201);
 assert.deepEqual(await response.json(),{created:true,state:'pending-confirmation'});
});
