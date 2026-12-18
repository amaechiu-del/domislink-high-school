import test from 'node:test';
import assert from 'node:assert/strict';
import {plan,policy} from '../scripts/deis-draft-plan.mjs';
const syllabus={jss1:{nerdc:{subjects:{Math:['Fractions','Fractions']}}}};
test('automatic optional review and all seven artifacts without duplicates',()=>{
  const jobs=plan(syllabus);assert.equal(jobs.length,7);assert.deepEqual(new Set(jobs.map(j=>j.kind)),new Set(policy.regenerate));
  assert.ok(jobs.every(j=>j.automaticGeneration&&j.reviewGatePassed&&!j.publicationAllowed&&!j.officialClaimsAllowed&&j.providerCalls===0));
  assert.deepEqual(jobs,plan(syllabus));
});
test('explicit review modes only affect review gate',()=>{
  for(const mode of ['single','independent'])assert.ok(plan(syllabus,mode).every(j=>j.automaticGeneration&&!j.reviewGatePassed&&!j.publicationAllowed));
  assert.throws(()=>plan(syllabus,'other'));
});
test('malformed topic lists rejected',()=>assert.throws(()=>plan({jss1:{nerdc:{subjects:{Math:[null]}}}})));
