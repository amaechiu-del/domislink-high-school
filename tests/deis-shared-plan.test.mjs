import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {templateInput,runSharedPlan} from "../scripts/deis-shared-plan.mjs";
const selection={level:"jss1",authority:"nerdc",subject:"Mathematics"};
const fixture={jss1:{nerdc:{subjects:{Mathematics:["Fractions","Fractions","Ratio"]}}}};
test("local subject adapter deduplicates and preserves deterministic topic IDs",()=>{
 const first=templateInput(fixture,selection);
 assert.equal(first.currentTopics.length,2);
 assert.equal(first.authorityId,"NERDC");assert.equal(first.qualification,"JSS1");
 assert.deepEqual(templateInput(fixture,{...selection,previous:fixture}).previousTopics,first.currentTopics);
 assert.throws(()=>templateInput(fixture,{...selection,subject:"missing"}));
 assert.throws(()=>templateInput(fixture,{...selection,authority:"bece"}));
});
test("actual JSS1 mathematics runs through pinned shared graph",{skip:!process.env.DEIS_CENTRAL_ROOT},()=>{
 const syllabus=JSON.parse(readFileSync(new URL("../syllabuses.json",import.meta.url),"utf8").replace(/^\uFEFF/,""));
 const input=templateInput(syllabus,selection);
 const p=runSharedPlan(process.env.DEIS_CENTRAL_ROOT,input);
 assert.ok(p.syllabus.items.some(t=>t.title==="Fractions"));
 assert.equal(p.generationRequests.length,4+3*input.currentTopics.length);
 assert.equal(p.officialSourceVerified,false);assert.equal(p.publicationAllowed,false);assert.equal(p.providerCalls,0);
 assert.equal(runSharedPlan(process.env.DEIS_CENTRAL_ROOT,{...input,previousTopics:input.currentTopics}).generationRequests.length,0);
});
