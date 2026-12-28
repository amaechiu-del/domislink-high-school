-- Reconcile with existing D1 schema before migration.
CREATE TABLE IF NOT EXISTS edu_eligibility_profiles (
 tenant_id TEXT NOT NULL, learner_subject TEXT NOT NULL,
 country TEXT NOT NULL CHECK(length(country)=2),
 age_group TEXT NOT NULL CHECK(age_group IN ('adult','minor')),
 PRIMARY KEY(tenant_id,learner_subject)
);
CREATE TABLE IF NOT EXISTS edu_eligibility_courses (
 tenant_id TEXT NOT NULL, course_id TEXT NOT NULL,
 published INTEGER NOT NULL CHECK(published IN (0,1)),
 requires_prerequisites INTEGER NOT NULL CHECK(requires_prerequisites IN (0,1)),
 PRIMARY KEY(tenant_id,course_id)
);
CREATE TABLE IF NOT EXISTS edu_eligibility_licenses (
 tenant_id TEXT NOT NULL, course_id TEXT NOT NULL,
 approved INTEGER NOT NULL CHECK(approved IN (0,1)),
 starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL CHECK(ends_at>starts_at),
 countries_json TEXT NOT NULL CHECK(json_valid(countries_json) AND json_type(countries_json)='array'),
 PRIMARY KEY(tenant_id,course_id)
);
CREATE TABLE IF NOT EXISTS edu_eligibility_prerequisites (
 tenant_id TEXT NOT NULL, learner_subject TEXT NOT NULL, course_id TEXT NOT NULL,
 verified INTEGER NOT NULL CHECK(verified IN (0,1)),
 PRIMARY KEY(tenant_id,learner_subject,course_id)
);
