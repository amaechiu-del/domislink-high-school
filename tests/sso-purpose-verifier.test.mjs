import test from 'node:test';
import assert from 'node:assert/strict';
import {createPurposeVerifier} from '../src/sso-purpose-verifier.mjs';
test('purpose mandatory',()=>assert.throws(()=>createPurposeVerifier({clientId:'test'})));
test('ID nonce mandatory',()=>assert.throws(()=>createPurposeVerifier({clientId:'test',purpose:'id'})));
test('invalid token rejected before fetch',async()=>{const verify=createPurposeVerifier({clientId:'test',purpose:'access',fetcher:()=>{throw Error('unexpected network')}});await assert.rejects(verify('invalid'),/Invalid token/);});
