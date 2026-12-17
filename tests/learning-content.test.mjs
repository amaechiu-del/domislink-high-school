import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
test('browser application parses',()=>assert.doesNotThrow(()=>new vm.Script(source)));
test('practice content disclosure retained',()=>assert.match(source,/not official examination material/));

test('examination controls present in HTML',()=>{const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');for(const id of ['exam-start','exam-submit','exam-clock','exam-history','exam-result','exam-subject','exam-minutes','exam-pass','exam-questions'])assert.ok(html.includes('id="'+id+'"'),id);});
