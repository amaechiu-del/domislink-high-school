import {test} from 'node:test';
import assert from 'node:assert/strict';
import {authorizeTenant as auth} from '../scripts/tenant-authorization.mjs';
const i={verified:true,sub:'student1'},m={verified:true,active:true,sub:'student1',tenantId:'school1',permissions:['lesson:read']},r={tenantId:'school1',permission:'lesson:read'};
test('verified membership permits exact permission',()=>assert.equal(auth(i,m,r).allowed,true));
test('unverified identity denied',()=>assert.equal(auth({...i,verified:false},m,r).status,401));
test('cross tenant denied',()=>assert.equal(auth(i,m,{...r,tenantId:'school2'}).status,403));
test('cross subject and inactive membership denied',()=>{assert.equal(auth(i,{...m,sub:'other'},r).allowed,false);assert.equal(auth(i,{...m,active:false},r).allowed,false);});
test('missing permission and unverified membership denied',()=>{assert.equal(auth(i,m,{...r,permission:'admin:write'}).allowed,false);assert.equal(auth(i,{...m,verified:false},r).allowed,false);});
