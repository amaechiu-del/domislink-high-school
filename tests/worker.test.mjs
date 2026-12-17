import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.mjs';
test('health returns service status',async()=>{const r=await worker.fetch(new Request('https://example.test/health'),{});assert.equal(r.status,200);assert.equal((await r.json()).status,'ok');});
test('unknown API fails closed',async()=>{assert.equal((await worker.fetch(new Request('https://example.test/api/students'),{})).status,404);});
test('static frontend delegated',async()=>{const r=await worker.fetch(new Request('https://example.test/'),{ASSETS:{fetch:()=>new Response('frontend')}});assert.equal(await r.text(),'frontend');});
test('health rejects writes',async()=>{assert.equal((await worker.fetch(new Request('https://example.test/health',{method:'POST'}),{})).status,405);});
