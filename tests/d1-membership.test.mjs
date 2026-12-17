import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lookupMembership} from '../src/d1-membership.mjs';
const row={tenant_id:'t',subject:'u',active:1,revision:0,permission:'read'};
const db=rows=>({prepare:sql=>{assert.ok(sql.includes('m.tenant_id=? AND m.subject=?'));return {bind:(...args)=>{assert.deepEqual(args,['t','u']);return {all:async()=>({success:true,results:rows})};}};}});
test('tenant-scoped permissions resolved',async()=>assert.deepEqual((await lookupMembership(db([row]),'u','t')).permissions,['read']));
test('missing membership denied',async()=>assert.equal(await lookupMembership(db([]),'u','t'),null));
test('cross tenant result rejected',async()=>assert.rejects(()=>lookupMembership(db([{...row,tenant_id:'other'}]),'u','t')));
test('inactive membership remains inactive',async()=>assert.equal((await lookupMembership(db([{...row,active:0}]),'u','t')).active,false));
