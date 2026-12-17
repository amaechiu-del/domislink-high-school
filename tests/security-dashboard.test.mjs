import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderSecurityDashboard as render} from '../scripts/security-dashboard.mjs';
test('dashboard escapes untrusted values and shows blocked acceptance',()=>{const html=render({inventoryComplete:false,accepted:false,generatedAt:'fixture',applications:[{id:'<script>alert(1)</script>',mode:'PRIVATE_ACCESS',status:'dependency_blocked',blockedBy:['identity']}]});assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>'));assert.ok(html.includes('Acceptance: Blocked'));assert.ok(html.includes('identity'));});
