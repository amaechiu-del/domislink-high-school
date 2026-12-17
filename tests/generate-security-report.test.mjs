import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateReport} from '../scripts/generate-security-report.mjs';
test('incomplete registry produces blocked dashboard and drift report',()=>{const x=generateReport({complete:false,entries:[]},[],[],{applications:[]},0);assert.equal(x.report.accepted,false);assert.ok(x.html.includes('Acceptance: Blocked'));assert.equal(x.drift.mutationsAuthorized,false);});
