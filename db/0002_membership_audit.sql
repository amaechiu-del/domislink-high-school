-- Proposed staging migration. No live execution.
CREATE TABLE IF NOT EXISTS edu_membership_audit (
 tenant_id TEXT NOT NULL, subject TEXT NOT NULL, revision INTEGER NOT NULL,
 actor_subject TEXT NOT NULL, permission TEXT NOT NULL,
 changed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(tenant_id,subject,revision)
);
