# Virtual High School local release-hardening report

- Commit: e0f08632105d617fd756be62de6af9e10096e184
- CI run: https://github.com/amaechiu-del/domislink-high-school/actions/runs/53190725957
- Browser: Chromium CI runtime
- Hosted preview: BLOCKED; no authorized HTTPS preview URL or Pages project configuration is present.

| Gate | Result | Evidence |
| --- | --- | --- |
| Deterministic public asset manifest | PASS | `public-asset-manifest.json` lists 15 public assets; Node tests verify existence. |
| Public asset privacy scan | PASS | Credentials, payment scripts, private URLs and personal email patterns blocked. |
| Service-worker cache versioning | PASS | Cache upgraded to `domislink-highschool-v3-local-hardening`; stale caches are deleted on activation. |
| Offline navigation fallback | PASS | Navigation requests fall back to cached `/index.html`; unavailable non-navigation content returns a readable 503 message. |
| Chromium public flow | PASS | Existing mobile Chromium release gate passed, including role routing, Lite Mode, search, lesson and quiz controls. |
| Mixed-content/network checks | PASS | Browser gate checks mixed-content requests and failed public asset requests; SVG namespace data URI is excluded from network scan. |
| Hosted service-worker verification | BLOCKED | Requires an authorized hosted preview URL; no production or DNS change was made. |

Commands executed by CI: `node --test tests/*.test.js`, `npm run validate:public`, `npm run test:browser`.
