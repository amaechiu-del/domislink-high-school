import test from 'node:test';
import assert from 'node:assert/strict';
import {audit} from '../scripts/audit-cloudflare-inventory.mjs';
test('SSO alias is a candidate not verified parity',()=>{assert.deepEqual(audit([{name:'domislink-sso-gateway'}],['domislink-sso'])[0],{worker:'domislink-sso-gateway',candidates:['domislink-sso'],sourceStatus:'candidate',findings:[]});});
test('sensitive values never appear in findings',()=>{const result=audit([{name:'legacy',bindings:[{type:'plain_text',name:'PAYSTACK_SECRET_KEY',text:'synthetic-sensitive-value'},{type:'secret_text',name:'POCKETBASE_URL'}],workers_dev:true}],[]);assert.deepEqual(result[0].findings,['plaintext_sensitive_binding','pocketbase_dependency','public_endpoint_review']);assert.ok(!JSON.stringify(result).includes('synthetic-sensitive-value'));});
test('unmatched remains unmatched',()=>assert.equal(audit([{name:'unknown'}],[])[0].sourceStatus,'unmatched'));
test('invalid inventory rejected',()=>assert.throws(()=>audit({},[]),TypeError));

test('sanitized string bindings detected',()=>assert.deepEqual(audit([{name:'legacy',bindings:['plain_text:PAYSTACK_SECRET_KEY','secret_text:POCKETBASE_URL']}],[])[0].findings,['plaintext_sensitive_binding','pocketbase_dependency']));
