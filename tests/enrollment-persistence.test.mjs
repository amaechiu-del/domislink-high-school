import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {persistPendingEnrollment} from '../src/enrollment-persistence.mjs';
test('atomic enrollment respects membership, consent, expiry and duplicates',async()=>{
 const sql=new DatabaseSync(':memory:');
 try{
 sql.exec('PRAGMA foreign_keys=ON; CREATE TABLE edu_memberships(tenant_id TEXT, subject TEXT, active INTEGER);');
 sql.exec(readFileSync(new URL('../schema-proposals/udbf-enrollment.sql',import.meta.url),'utf8'));
 const db={prepare:query=>({bind:(...args)=>({run:async()=>({success:true,meta:sql.prepare(query).run(...args)})})})};
 const proposal={tenantId:'school',learnerId:'student',courseId:'math',state:'eligible-pending-confirmation'};
 const input={proposal,ageGroup:'minor',evidenceId:'proof',now:50};
 assert.equal((await persistPendingEnrollment(db,input)).created,false);
 sql.exec("INSERT INTO edu_memberships VALUES ('school','student',1);");
 assert.equal((await persistPendingEnrollment(db,input)).created,false);
 sql.exec("INSERT INTO edu_enrollment_consent VALUES ('other','student','math','proof',1,100,NULL);");
 assert.equal((await persistPendingEnrollment(db,input)).created,false);
 sql.exec("INSERT INTO edu_enrollment_consent VALUES ('school','student','math','proof',1,40,NULL);");
 assert.equal((await persistPendingEnrollment(db,input)).created,false);
 sql.exec("UPDATE edu_enrollment_consent SET expires_at=100, revoked_at=30 WHERE tenant_id='school';");
 assert.equal((await persistPendingEnrollment(db,input)).created,false);
 sql.exec("UPDATE edu_enrollment_consent SET revoked_at=NULL WHERE tenant_id='school';");
 assert.equal((await persistPendingEnrollment(db,input)).created,true);
 assert.equal((await persistPendingEnrollment(db,input)).created,false);
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM edu_enrollments').get().n,1);
 }finally{sql.close();}
});
