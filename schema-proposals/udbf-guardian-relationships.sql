-- Candidate only; reconcile with central identity and existing D1 before applying.
CREATE TABLE IF NOT EXISTS edu_guardian_relationships (
 tenant_id TEXT NOT NULL, guardian_subject TEXT NOT NULL, learner_subject TEXT NOT NULL,
 verification_ref TEXT NOT NULL, verified_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL CHECK(expires_at>verified_at),
 revoked_at INTEGER CHECK(revoked_at>=verified_at),
 CHECK(guardian_subject<>learner_subject),
 PRIMARY KEY(tenant_id,guardian_subject,learner_subject)
);
CREATE TABLE IF NOT EXISTS edu_guardian_consent_audit (
 tenant_id TEXT NOT NULL, learner_subject TEXT NOT NULL, course_id TEXT NOT NULL,
 evidence_id TEXT NOT NULL, guardian_subject TEXT NOT NULL, policy_version TEXT NOT NULL,
 created_at INTEGER NOT NULL,
 PRIMARY KEY(tenant_id,learner_subject,course_id,evidence_id),
 FOREIGN KEY(tenant_id,learner_subject,course_id,evidence_id)
 REFERENCES edu_enrollment_consent(tenant_id,learner_subject,course_id,evidence_id)
);
