# SEC-476–500 — live acceptance checklist

Status: BLOCKED. No production authorization is granted by this document.

Run the read-only staging collector on a trusted machine from the repository root:
`node scripts/collect-staging-security.mjs`

Configure CF_ACCOUNT_ID, CF_READONLY_TOKEN (account-scoped Worker settings read access), and SECURITY_EVIDENCE_KEY_HEX (32 random bytes encoded as 64 hex characters) through a secure environment. Never commit values or the resulting evidence file. The collector refuses to overwrite its output.

The signed settings snapshot is deliberately incomplete. Before acceptance, independently verify Access policies, disabled bypass URLs, authenticated health and full readiness, D1 tenant isolation, central SSO token verification, exact tested source SHA, and a tested rollback version. The evidence signing key must remain with trusted collectors. Production changes require separate explicit approval. No D1 provisioning is authorized.
