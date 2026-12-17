import {test} from 'node:test';
import assert from 'node:assert/strict';
import {revokePermission as revoke} from '../src/d1-permission-revocation.mjs';
const identity={verified:true,sub:'admin'},input={tenantId:'t',subject:'u',permission:'read',revision:1};
test('unverified identity and self changes rejected before database',async()=>{assert.equal((await revoke(null,{},input)).status,401);assert.equal((await revoke(null,identity,{...input,subject:'admin'})).status,403);});
test('administrative permission cannot be revoked by this operation',async()=>assert.equal((await revoke(null,identity,{...input,permission:'roles:manage'})).status,403));
test('transaction uses parameterized tenant and revision guard',async()=>{const db={prepare:sql=>({bind:(...args)=>({sql,args})}),batch:async statements=>{assert.equal(statements.length,3);assert.ok(statements[0].sql.includes('m.revision=?'));assert.ok(statements[0].sql.includes("p.permission='roles:manage'"));assert.ok(statements[2].sql.includes('changes()=1'));return statements.map(()=>({success:true,meta:{changes:1}}));}};assert.equal((await revoke(db,identity,input)).status,200);});
test('no matching authorized revision returns conflict',async()=>{const db={prepare:()=>({bind:()=>({})}),batch:async()=>Array.from({length:3},()=>({success:true,meta:{changes:0}}))};assert.equal((await revoke(db,identity,input)).status,409);});
