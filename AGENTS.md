# DomisLink construction policy

1. Inspect existing GitHub repositories, branches and deployments before creating applications.
2. Reuse central SSO, OneLink, Pay, AI Studio, Communications, Branding, Registry and PWA services; no PocketBase.
3. Implement functional features, distinguish prototypes from production functionality.
4. Parallelize independent batches on isolated branches; coordinate shared interfaces.
5. Commit meaningful changes with traceable evidence.
6. Execute tests and record results; test files alone are not acceptance.
7. Maintain dependency and progress registers with commit, test and deployment evidence.
8. Deploy incrementally to protected staging only; keep workers.dev and previews disabled.
9. Identify partial and incomplete features explicitly; never claim unverified completion.
10. Preserve production, avoid unauthorized expenditure, secrets exposure and destructive actions.
11. Document rollback and continue independent work when dependencies are blocked.

## Shared educational engine
Reuse versioned curriculum, lesson, question, examination, tutoring and PWA contracts across High School, Aviation Academy, WAEC Hub, StudyDeck and related apps. Inspect existing implementations before extracting shared modules. Original practice content must be distinguished from official material. Automatic original draft generation is the standard. Instructor review is optional by default; single and independent review are selectable. Official source verification and separate production approval remain mandatory. Do not treat generation or review as publication. Enforce verified tenant membership and guardian relationships server-side. Local records are practice-only.

## Deployment
Use the existing domislink-high-school-staging Worker; do not create a duplicate. Bootstrap deployment is not application acceptance. Academic D1 provisioning remains held. Do not weaken readiness to hide missing dependencies. Production routing and DNS changes require explicit authorization. No paid provider calls without approval.

DEIS policy snapshot: `config/deis-generation-policy.json`, pinned to Central Registry commit `11b58564f46d6537e04088a6c057420d75aab295`. Use `node scripts/deis-draft-plan.mjs` for a zero-spend plan from the existing syllabus. Existing provider scripts are legacy; do not execute them without provider/cost and release authorization.
