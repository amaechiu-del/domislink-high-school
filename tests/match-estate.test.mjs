import test from 'node:test';
import assert from 'node:assert/strict';
import {match} from '../scripts/match-estate.mjs';
const repos=[{owner:'amaechiu-del',name:'domislink-sso',id:'1468434655'},{owner:'amaechiu-del',name:'domislink-www',id:'1276372306'},{owner:'amaechiu-del',name:'domislink-website',id:'1468438411'}];
test('SSO gateway alias',()=>{const [r]=match([{name:'domislink-sso-gateway'}],repos);assert.equal(r.candidates[0].id,'1468434655');assert.equal(r.productionEligible,false);});
test('ambiguous headquarters remains candidate only',()=>{const [r]=match([{name:'domislink-headquarters-v2'}],repos);assert.equal(r.candidates.length,2);assert.equal(r.status,'candidate_only');});
test('unmatched worker',()=>assert.equal(match([{name:'dawn-bird-133b'}],repos)[0].status,'unmatched'));
test('exact name never authorizes deployment',()=>assert.equal(match([{name:'domislink-sso'}],repos)[0].productionEligible,false));
