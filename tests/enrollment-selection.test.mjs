import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveEnrollmentSelection} from '../src/enrollment-selection.mjs';
const selection={level:'sss1',syllabus:'waec'};
const course={id:'approved-course',tenantId:'school',...selection,published:true};
test('resolves approved selection without granting admission',()=>{
 const r=resolveEnrollmentSelection({...selection,guardianConsent:true},{tenantId:'school',courses:[course]});
 assert.deepEqual(r,{status:200,courseId:'approved-course',tenantId:'school',state:'selection-only'});
});
test('rejects invalid selection and unpublished or cross tenant mappings',()=>{
 assert.equal(resolveEnrollmentSelection({level:'university',syllabus:'waec'},{tenantId:'school',courses:[course]}).status,400);
 for(const c of [{...course,published:false},{...course,tenantId:'other'}])assert.equal(resolveEnrollmentSelection(selection,{tenantId:'school',courses:[c]}).status,404);
 assert.equal(resolveEnrollmentSelection(selection,{tenantId:'school',courses:[course,course]}).status,409);
});
