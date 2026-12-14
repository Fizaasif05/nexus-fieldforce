# Security

## Security Philosophy

Defense‑in‑depth: never trust the client. Every request is authenticated and authorised on the server. Data is never cached client‑side that could impersonate a user. All secrets are managed via environment variables and never committed to the repository.

---

## Authentication

- **Access token**: 15‑minute JWT, delivered as `Authorization: Bearer <token>` header or `?token=` query param. Never stored in localStorage on web; stored in AsyncStorage on mobile with explicit `setTokens`/`clearTokens` API.
- **Refresh token**: HTTP‑only, `SameSite=Strict` cookie named `nff_refresh`, 7‑day expiry. Rotated on every use (login, logout, refresh) by incrementing `User.tokenVersion`.
- **Cookie security**: `httpOnly`, `secure` (in production behind HTTPS), `path=/`, `domain` unset (top‑level only).
- **Token introspection**: API middleware `requireAuth` extracts the token, verifies via `verifyAccessToken`, and sets `req.user = { id, userId, role, distributorId }`. If verification fails, a `401` is returned and the cookie is cleared.

---

## Password Security

- **Hashing**: `bcryptjs` cost 12 (≈ 120 ms work factor). Never stored in plain text; `passwordHash` field is `select: false` in Mongoose query projections, so it never appears in API responses.
- **Length**: minimum 8 characters; enforced by Zod `registerUserSchema`.
- **Complexity**: not enforced (to keep onboarding simple), but bcrypt’s cost factor provides strong resistance.
- **Password reset**: not implemented in v1; managers create users via `POST /users` with a password.

---

## Authorization

- **RBAC**: Every endpoint handler first runs `requireAuth`, then `requireRole(...roles)`. The roles check uses `role` from the JWT payload; `distributorId` is added from the database record.
- **Distributor scoping**: Queries (find, findOne) automatically add a `distributorId` filter when the authenticated user is not a manager. E.g. `Shop.find({ distributorId: req.user.distributorId })` for distributor users; managers see all distributors.
- **Endpoint‑level checks**: Sensitive actions (delete user, create shop, check‑in) have explicit `requireRole('manager')` or `requireRole('agent')` middleware.

---

## Geofencing Security

- **Server‑side only**: The client‑provided GPS coordinates are **never** trusted for the final accept/reject decision. The server always runs a `$near` query against `Shop.location` (2dsphere index) with `maxDistance: GEOFENCE_METERS` (default `100`).
- **Mock‑location rejection**: On the mobile app, if `expo‑location` reports `mocked: true`, the check‑in is aborted before the API call even happens, with the error `"Mock location detected"`.
- **Accuracy gate**: `gpsAccuracyMeters` must be ≤ a reasonable threshold (configurable; default allows any positive number). Very low accuracy (e.g. < 5 m on a device that normally reports 10‑20 m) is flagged but not rejected solely on that basis.

---

## Fraud Prevention

| Threat | Mitigation | Status |
|--------|------------|--------|
| **Fake GPS check‑in** | Server‑side `$near` geofence + mock‑location detection | Implemented |
| **Token theft** | Short‑lived access token (15 min) + refresh‑token rotation + HTTP‑only cookie | Implemented |
| **Brute‑force login** | Rate limit: 10 auth attempts / 15 min per IP | Implemented |
| **SQL/NoSQL injection** | All inputs validated via Zod schemas; Mongoose uses parameterized queries; `mongo-sanitize` middleware enabled | Implemented |
| **XSS** | `xss-clean` middleware on all routes; response data does not include HTML‑unsafe chars without encoding | Implemented |
| **CORS abuse** | `CORS_ORIGINS` explicitly lists allowed origins; `credentials: true` only for listed origins | Implemented |
| **Privilege escalation** | `requireRole` on every endpoint; distributor users filtered by `distributorId` | Implemented |
| **Audit trail** | `AuditLog` collection with TTL 90 days; every action (login, checkin, order_placed, report_submitted) is logged with actor, IP, user‑agent | Implemented |

---

## Input Validation

- **Zod schemas** are defined for every endpoint’s body, query, and params (see `apps/api/src/middleware/validate.ts`).
- Validation runs **before** the route handler; if invalid, a `400` with `ERR_VALIDATION` is returned immediately.
- Schemas cover: string enums, required/optional fields, regex patterns (email, phone), array items (orders’ items), GeoJSON Point format (`[lng, lat]`), and range numbers (geofence meters).

---

## Transport Security

- **HTTPS only** in production. Development may use `http://localhost` but must not be committed.
- **CORS**: `CORS_ORIGINS` env var (default `http://localhost:5173,http://localhost:8081`). No `*` wildcard; each origin must be listed.
- **Cookies**: `secure` flag enabled in production; `httpOnly` prevents JavaScript access.

---

## Headers & Middleware (order of execution)

1. `helmet()` — sets security‑relevant HTTP headers (X‑Content‑Type‑Options, X‑Frame‑Options, Referrer‑Policy, etc.)
2. `cors({ origin: CORS_ORIGINS, credentials: true })` — allows only whitelisted origins with cookies
3. `express.json({ limit: '5mb' })` — parses JSON bodies; also limits size to avoid abuse
4. `mongoSanitize()` — prevents NoSQL injection in query strings
5. `xssClean()` — strips script tags from request bodies
6. `rateLimit({ windowMs: 15 * 60 * 1000, max: 300 })` — general API rate limit
7. `requireAuth` — extracts & verifies JWT
8. `requireRole(...roles)` — checks role inclusion
9. Route handler (service → controller → response)
10. `errorHandler` — catches async errors, returns standardized `{ success, message, code }`

---

## Secrets Management

- **Never** commit `.env` files or any file containing real secrets.
- `.env` files are listed in `.gitignore` (root and each app).
- Secrets are injected at deployment time (Vercel/Render dashboard or `docker run -e`).
- The codebase uses `process.env.VARIABLE_NAME`; there are no hard‑coded strings.
- Logging (pino) redacts anything that looks like a secret (`*secret*`, `*token*`, passwords).

---

## File Upload Security

- **Multer** middleware on `/uploads/selfie`:
  - `maxCount: 1` (one file only)
  - `fileFilter: (req, file, cb) => { if (file.mimetype.startsWith('image/')) cb(null, true); else cb(new Error('Only images!'), false); }`
  - `limits: { fileSize: 5 * 1024 * 1024 }` (5 MB absolute)
- **Served files** via `GET /uploads/selfies/:userId/:filename`; no authentication required (public URL), but ownership is verified by the filename pattern (derived from user ID).
- **Virus scanning**: not implemented in v1; uploaded files are image/* only.

---

## Threat Model

| Threat | Mitigation | Status |
|--------|------------|--------|
| **Fake GPS check‑in** | Server‑side geofence + mock‑location detection | Implemented |
| **Token theft** | Short‑lived access token (15 min) + refresh‑token rotation + HTTP‑only cookie | Implemented |
| **Brute‑force login** | Rate limit: 10 auth attempts / 15 min per IP | Implemented |
| **SQL/NoSQL injection** | Zod validation + mongo‑sanitize + parameterized Mongoose queries | Implemented |
| **XSS** | `xss-clean` middleware + safe response encoding | Implemented |
| **CORS abuse** | Explicit origin allowlist + `credentials: true` only for listed origins | Implemented |
| **Privilege escalation** | `requireRole` on every endpoint; distributor users filtered by `distributorId` | Implemented |
| **Password leak** | Hashed with bcryptjs cost 12; never returned in API responses | Implemented |
| **Audit blind spot** | `AuditLog` with TTL 90 days; every state change is recorded | Implemented |

---

## Deployment Security Checklist

- [ ] `NODE_ENV` is set to `production` on the hosted backend.
- [ ] `CORS_ORIGINS` contains only the production frontend URL (no `*` or localhost).
- [ ] `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` are strong, randomly generated strings (at least 32 characters).
- [ ] `MONGODB_URI` uses a dedicated Atlas user with least‑privilege roles (readWrite on `nff`, not dbAdmin).
- [ ] `GEOFENCE_METERS` is set to a sensible value (default 100); `BYPASS_GEOFENCE` is **not** set to `true` in production.
- [ ] HTTPS is enforced (Render/Vercel provide this automatically; if custom domain, add SSL cert).
- [ ] Cookie `secure` flag is enabled (handled by Render/Vercel when behind HTTPS).
- [ ] `MONGODB_URI` does not contain credentials in plain sight in logs (masked in pino configuration).
- [ ] `SEED_MANAGER_PASSWORD` and other seed env vars are removed from the repo after initial setup; `.env` is git‑ignored.
- [ ] Rate limits are appropriate for expected traffic (auth: 10/15min, general: 300/15min).
- [ ] File upload max size (5 MB) is sufficient; no additional virus‑scan step.
- [ ] Audit log TTL (90 days) is set and the collection is not growing unboundedly.
- [ ] All `.env` files are listed in `.gitignore` at every level (root, `apps/api`, `apps/web`, `apps/mobile`).
- [ ] No secret strings appear in the source code (run `grep -R "SECRET\|PASSWORD\|TOKEN" --include="*.ts" --include="*.js" .` excluding `node_modules` and `.env`).