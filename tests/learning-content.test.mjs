import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
test('browser application parses',()=>assert.doesNotThrow(()=>new vm.Script(source)));
test('practice content disclosure retained',()=>assert.match(source,/not official examination material/));
