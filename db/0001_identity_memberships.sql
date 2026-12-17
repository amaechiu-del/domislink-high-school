-- Proposed staging migration only; do not apply without approval.
CREATE TABLE IF NOT EXISTS edu_memberships (
 tenant_id TEXT NOT NULL, subject TEXT NOT NULL,
 active INTEGER NOT NULL DEFAULT 0 CHECK(active IN (0,1)),
 revision INTEGER NOT NULL DEFAULT 0 CHECK(revision >= 0),
 PRIMARY KEY(tenant_id,subject)
);
CREATE TABLE IF NOT EXISTS edu_membership_permissions (
 tenant_id TEXT NOT NULL, subject TEXT NOT NULL, permission TEXT NOT NULL,
 PRIMARY KEY(tenant_id,subject,permission),
 FOREIGN KEY(tenant_id,subject) REFERENCES edu_memberships(tenant_id,subject) ON DELETE CASCADE
);
