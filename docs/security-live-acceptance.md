# SEC-476–500 — live acceptance checklist

Status: BLOCKED. No production authorization is granted by this document.

Run the read-only staging collector on a trusted machine from the repository root:
`node scripts/collect-staging-security.mjs`

Configure CF_ACCOUNT_ID, CF_READONLY_TOKEN (account-scoped Worker settings read access), and SECURITY_EVIDENCE_KEY_HEX (32 random bytes encoded as 64 hex characters) through a secure environment. Never commit values or the resulting evidence file. The collector refuses to overwrite its output.

The signed settings snapshot is deliberately incomplete. Before acceptance, independently verify Access policies, disabled bypass URLs, authenticated health and full readiness, D1 tenant isolation, central SSO token verification, exact tested source SHA, and a tested rollback version. The evidence signing key must remain with trusted collectors. Production changes require separate explicit approval. No D1 provisioning is authorized.

## REC-04 reconciliation (2026-12-20)

Cloudflare agent follow-up reports repeated denial of Access creation and no domain attachment. Preserve this stop condition; no mutation retry, alternate route or provisioning. A future explicitly approved action must satisfy the existing manifest: `EDU Staging - High School`, exact root hostname, eight-hour session, owner-only human allow rule and exactly one verified existing service-auth token for automated probes. A 24-hour duration or replacement app name is not the approved contract. Reconcile the service token with the owner before any new provisioning; no token creation is implied. Do not attach the custom domain with owner-only policy evidence alone.

The domain gate expects complete normalized current Access app and policy inventory for the exact account and hostname: applicationInventoryComplete, matchingApplicationCount=1, conflictingApplicationCount=0, application {name,type,domain,sessionDuration,appLauncherVisible}, complete policies and verified service token. These fields describe trusted operator observations, not automatically verified live evidence. Policy must contain only the reviewed owner email and exact service-auth token, no broad bypass, duplicate or path-specific app.

When Cloudflare explicitly authorizes and the existing protected hostname is verified, run from a trusted machine with existing `ACCESS_CLIENT_ID`, `ACCESS_CLIENT_SECRET`, and the independently verified exact `ACCESS_TEAM_ORIGIN` (https://your-team.cloudflareaccess.com) in the environment:

```sh
node scripts/probe-staging.mjs
```

Probe requests never follow redirects or print credentials. Anonymous 401/403 or a redirect to the configured team's login endpoint is only observed denial, not verification of policy membership. Health must identify the expected service; explicit ASSETS/CACHE healthy and DB=false /ready 503 is bootstrap only, never full acceptance. No D1 provisioning is authorized. Full release acceptance also requires the existing signed evidence, exact commit and tested rollback gates.

## Browser identity readiness extension (2026-12-21)

The existing probe CLI additionally requests GET /api/auth/readiness and GET /api/auth/session with the same approved service token and no browser cookie. It does not invoke login, callback, logout, or any write. It can report only exact configured identity and existing table shape, plus observed application-level anonymous session denial. REC-04 remains on hold; do not run on any alternate origin or retry an Access mutation. The full evidence validator now separately requires verified registration/issuer, actual browser login, replay and cross-tenant denial, membership revocation, local logout, and OneLink registration evidence. A dry run, fixture, or read-only probe cannot establish those gates. No database provisioning or migration.
