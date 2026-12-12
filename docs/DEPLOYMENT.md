# Deployment (Local-first)

> No cloud deployment in this phase. This document covers local run and notes for a future deployment. No real secrets.

## Local (current)
1. Install Node 20 + pnpm 9 + MongoDB locally.
2. `npx pnpm install`
3. Copy each `apps/*/.env.example` to `apps/*/.env` and fill local values.
4. Start MongoDB (`mongodb://127.0.0.1:27017/nexus_fieldforce`).
5. `npx pnpm dev`
   - API: http://localhost:4000
   - Web: http://localhost:5173
   - Mobile: Expo dev server (see terminal)

## Env files
| File | Purpose |
|---|---|
| `apps/api/.env.example` | API config (DB, JWT secrets, CORS, rate limits, uploads) |
| `apps/web/.env.example` | Web config (API URL, Google Maps key placeholder) |
| `apps/mobile/.env.example` | Mobile config (API URL, Google Maps key placeholder) |

Real `.env` files are gitignored. Never commit them.

## Future deployment notes (non-binding)
- Run API behind a reverse proxy with TLS.
- Use managed MongoDB with auth/TLS; provide URI via env.
- Set strong random JWT secrets via secret manager (not files in git).
- Restrict CORS_ORIGINS to real domains.
- Serve uploads from object storage with signed URLs (replace local disk adapter).
- Enable structured log shipping; keep redaction.
- Run CI (lint/typecheck/test) on every PR.
