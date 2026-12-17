import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assessIncidents as assess} from '../scripts/security-incidents.mjs';
const a={id:'app',mode:'PRIVATE_ACCESS',status:'accepted'},r=applications=>({applications,inventoryComplete:true});
test('regression prioritized',()=>{const x=assess(r([a]),r([{...a,status:'review_required'}]));assert.equal(x.incidents[0].priority,'high');assert.equal(x.mutationsAuthorized,false);});
test('incomplete inventory requires review',()=>assert.equal(assess(r([]),{applications:[],inventoryComplete:false}).requiresReview,true));
test('unchanged complete inventory has no new incidents',()=>assert.equal(assess(r([a]),r([a])).requiresReview,false));
