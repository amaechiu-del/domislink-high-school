-- Review against existing D1 schema before assigning migration number.
-- No destructive changes. Consent references are opaque verified evidence IDs.
CREATE TABLE IF NOT EXISTS edu_enrollment_consent (
 tenant_id TEXT NOT NULL,
 learner_subject TEXT NOT NULL,
 course_id TEXT NOT NULL,
 evidence_id TEXT NOT NULL,
 verified_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL CHECK(expires_at > verified_at),
 revoked_at INTEGER CHECK(revoked_at IS NULL OR revoked_at >= verified_at),
 PRIMARY KEY(tenant_id, learner_subject, course_id, evidence_id)
);
CREATE TABLE IF NOT EXISTS edu_enrollments (
 tenant_id TEXT NOT NULL,
 learner_subject TEXT NOT NULL,
 course_id TEXT NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('pending-confirmation','active','withdrawn')),
 age_group TEXT NOT NULL CHECK(age_group IN ('adult','minor')),
 consent_evidence_id TEXT,
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL CHECK(updated_at >= created_at),
 PRIMARY KEY(tenant_id, learner_subject, course_id),
 CHECK(age_group='adult' OR consent_evidence_id IS NOT NULL),
 FOREIGN KEY(tenant_id,learner_subject,course_id,consent_evidence_id)
 REFERENCES edu_enrollment_consent(tenant_id,learner_subject,course_id,evidence_id)
);
