# Security

> Local-first project. No cloud deployment in this phase. No real secrets in this repo.

## Threat model (summary)

| Asset | Threat | Mitigation |
|---|---|---|
| User credentials | Brute force / credential stuffing | bcrypt cost 12, rate-limit auth (10/15min), strong password min 8 chars, audit log on login/fail |
| JWT tokens | Theft / replay | Access token 15m, refresh 7d in httpOnly+Secure+SameSite=Strict cookie (web) / SecureStore (mobile); access token in memory only; refresh rotation on use |
| API inputs | Injection / XSS / pollution | Zod validation on every body/query/param; mongo-sanitize; xss-clean; hpp; helmet; JSON limit 1mb |
| Location data | Spoofing / mock GPS | Server-side geofence (100m, `$near`); reject `isMockLocation=true`; audit log; record accuracy/device info |
| Uploaded media | Malicious file / traversal | Multer allowlist (jpeg/png/webp), 5MB max, random uuid filename, per-user dir, ownership-checked serving route, no directory listing |
| Secrets | Leakage to git/logs | `.env` gitignored; `.env.example` placeholders only; Husky pre-commit blocks `.env` staging + gitleaks; pino redact; no secrets in code/comments/tests |
| Authorization | IDOR / privilege escalation | RBAC middleware on EVERY endpoint; agents see own records only; managers scoped to distributor; distributors read-only |
| Availability | Abuse / DoS | Rate limiting (general 300/15min, auth 10/15min), body size limit, timeouts |

## Security checklist
- [ ] `.env` files are gitignored; only `.env.example` committed
- [ ] No real secrets in code, comments, tests, docs, or git history
- [ ] Helmet, CORS allowlist, rate limiting, mongo-sanitize, xss-clean, hpp enabled
- [ ] Zod validation on every request body/query/param
- [ ] JWT access (15m) + refresh (7d) with rotation; refresh cookie httpOnly/Secure/SameSite=Strict
- [ ] Passwords hashed with bcrypt cost 12; min length 8
- [ ] RBAC enforced on every endpoint
- [ ] Geofence enforced server-side (100m); mock locations rejected + audited
- [ ] Uploads: mime allowlist, size limit, random names, ownership-checked serving
- [ ] AuditLog for login, login-fail, checkin, order-placed, role-change (TTL 90 days)
- [ ] Pino logger redacts password/token/authorization/cookie
- [ ] Error responses: `{ success, message, code }` (no stack traces to clients in prod)
- [ ] Pre-commit: blocks `.env`, runs gitleaks + lint-staged
- [ ] CI runs lint + typecheck + tests

## Reporting a vulnerability
This is a local project. Report security issues privately to the maintainer/owner of this workspace. Do not post secrets in issue trackers.
