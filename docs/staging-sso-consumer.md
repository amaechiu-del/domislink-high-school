# High School staging Central SSO consumer

Central SSO SDK pinned to fc86f835420aa6e4abed5943d0fa17860631baf8; the staging validation workflow compares the vendored Worker module against the exact source and runs the SDK tests. A production-issuer JWT assumption in the previous tenant route is replaced by the recovered ordinary-client opaque-token userinfo contract. Never send ID tokens to the API.

The existing GET membership route requires `TENANT_API_ENABLED=true`, `SSO_USERINFO_ENABLED=true`, `SSO_IDENTITY_MODE=staging-opaque-userinfo-v1`, the exact staging issuer and proposed client ID, and existing authoritative DB membership and permission. These flags are intentionally unset in Wrangler. The API does not grant roles from userinfo, registry grants, email or a caller's tenant claim. Upstream failure is 503; revoked/wrong-client credentials 401; missing local membership/permission 403.

No callback route or browser sign-in is provided by this API batch; the proposed High School callback must be implemented and verified before client registration. Hosted SSO, Access, D1, and OneLink registration are unverified; no infrastructure changed.
