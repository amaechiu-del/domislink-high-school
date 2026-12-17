import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planRoleChange as plan} from '../src/role-administration.mjs';
const i={verified:true,sub:'admin'},a={verified:true,active:true,sub:'admin',tenantId:'t',permissions:['roles:manage','read']},t={verified:true,active:true,sub:'student',tenantId:'t',revision:1},r={verified:true,tenantId:'t',id:'reader',permissions:['read']};
test('valid delegation plans only',()=>{const x=plan(i,a,t,r,'t');assert.equal(x.allowed,true);assert.equal(x.mutationsAuthorized,false);assert.equal(x.expectedRevision,1);});
test('cross tenant and self modification denied',()=>{assert.equal(plan(i,a,{...t,tenantId:'other'},r,'t').allowed,false);assert.equal(plan(i,a,{...t,sub:'admin'},r,'t').allowed,false);});
test('privilege escalation denied',()=>{for(const p of ['write','roles:manage'])assert.equal(plan(i,a,t,{...r,permissions:[p]},'t').allowed,false);});
test('unverified role or missing revision denied',()=>{assert.equal(plan(i,a,t,{...r,verified:false},'t').allowed,false);assert.equal(plan(i,a,{...t,revision:undefined},r,'t').allowed,false);});
