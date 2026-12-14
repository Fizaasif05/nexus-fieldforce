# Changelog

All notable changes to Nexus FieldForce will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## v1.0.0 — December 2026 — Initial Release

### Added
- **Full feature set**:
  - Manager web dashboard (Dashboard, Live agents, Orders, Agents, Routes, Shops, Settings, Distributor)
  - Agent mobile app (Home, Route, Orders, Profile) with Expo Router navigation
  - Node.js + Express + MongoDB backend with JWT auth (access token + refresh cookie)
  - Role‑based access control (agent / manager / distributor)
  - 100 m geofence enforcement with server‑side `$near` query and mock‑location blocking
  - Offline‑first workflow: MMKV‑backed queue auto‑syncs via NetInfo on reconnection
  - Socket.IO real‑time updates (`agent:checkin`, `order:placed`)
  - Heatmap gradient (violet → pink → amber) for sales zones
  - PDF visit‑report generation (Puppeteer)
  - Excel export of orders table
  - Quick Reorder from last order
  - Voice‑to‑text for visit reports (`@react-native-voice`)
  - Selfie capture and upload (Expo Camera, 5 MB max, image/*)
  - Status pills for order/visit status (placed = violet, confirmed = cyan, cancelled = rose, pending = amber)
  - **Cosmic Nebula** colour theme: primary `#7C5CFF`, accent `#22D3EE`, surface `#111318`, card `#171A21`, border `#262A35`, text `#F1F5F9`, muted `#8B93A5`, gradients `gradientPrimary` (violet→cyan) and `gradientAccent` (pink→violet)
  - Command Palette (Ctrl+K) for quick navigation
  - Next‑Best‑Shop sorting by GPS distance
  - 2dsphere geospatial indexes on `Shop.location` and `Visit.checkInLocation`
  - AuditLog with TTL 90 days
  - Bcryptjs password hashing cost 12
  - Rate limiting (auth: 10/15 min, general: 300/15 min)
  - CORS whitelist, Helmet, XSS‑clean, mongo‑sanitize middleware
  - Deprecated `bcrypt` → migrated to `bcryptjs`

### Changed
- Migrated from `bcrypt` to `bcryptjs` (Easier native build, same API).
- Updated Tailwind config to use Cosmic Nebula token vars (`--nb‑*).
- Updated `packages/ui‑tokens` colours, radii, shadows, fonts, spacing, motion to final palette.
- Renamed several CSS custom properties (e.g. `--nf‑*` → `--nb‑*` for "Nexus Border").
- Improved error messages and standardised response format `{ success, data, message, code }`.
- Re‑structured `packages/` layout: `ui‑tokens` now the sole shared design‑token package.

### Fixed
- TypeScript errors in `OrdersPage.tsx` (agent typing, destructuring).
- CORS configuration for Vercel + Render deployment.
- MongoDB connection string encoding in `.env` examples.
- Mock‑location detection on Android (extra permission check).
- `pnpm seed` creating duplicate manager when run twice (added idempotency check).
- Socket.IO auth token forwarding from web to mobile.

### Security
- Added `BYPASS_GEOFENCE` env var guard (must not be `true` in production).
- Hardened `CORS_ORIGINS` to explicit origin list only.
- Added `mongo‑sanitize` and `xss‑clean` middleware.
- Rate limits now enforced (10 auth / 15 min, 300 general / 15 min).
- AuditLog TTL set to 90 days with automatic purge.
- Password hashing via bcryptjs cost 12; `passwordHash` never returned in API responses.

---