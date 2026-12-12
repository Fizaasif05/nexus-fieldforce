# Nexus FieldForce

Local-first field sales platform for distributors and pharma teams.

> **Status:** Phase 5 (mobile agent app) in progress. API core flows (Phase 3) and manager web dashboard (Phase 4) implemented; hardening/docs remain. No real secrets.

## What this is
- **Manager web dashboard** (`apps/web`): React + Vite + TypeScript â€” live agent map, routes, orders, visits, analytics.
- **Field agent mobile app** (`apps/mobile`): Expo + React Native â€” route, GPS check-in, orders, visit reports, offline-first.
- **API** (`apps/api`): Node.js + Express + MongoDB + Socket.IO.
- **Shared packages**: `packages/shared-types` (Zod schemas), `packages/api-client` (typed client), `packages/ui-tokens` (design tokens).

## Monorepo layout
```
nexus-fieldforce/
â”œâ”€â”€ apps/
â”‚   â”œâ”€â”€ api/          # Express API
â”‚   â”œâ”€â”€ web/          # Manager dashboard (Vite)
â”‚   â””â”€â”€ mobile/       # Agent app (Expo)
â”œâ”€â”€ packages/
â”‚   â”œâ”€â”€ shared-types/
â”‚   â”œâ”€â”€ api-client/
â”‚   â””â”€â”€ ui-tokens/
â”œâ”€â”€ docs/
â””â”€â”€ turbo.json
```

## Prerequisites (local)
- Node.js **v20.x**
- pnpm **9.x** (workspace-local via `corepack`/`npx pnpm` is fine; do NOT install globally)
- MongoDB running locally at `mongodb://127.0.0.1:27017/nexus_fieldforce` (or your own local URI)
- (Optional) Google Maps API key for map features â€” app runs without it (graceful placeholder)

## Local Node version
This project uses a portable Node 20 in `.tools/node20` (gitignored) when a system Node 20 manager is not available.

Activate it for the **current PowerShell session only** (does not modify system PATH permanently):

```powershell
$env:PATH = "F:\nexus_fieldforce\.tools\node20;" + $env:PATH
node -v   # should print v20.18.0
```

Then run the usual workspace commands (e.g. `npx pnpm@9.12.3 install`). Do **not** commit the `.tools/` folder.
## Local setup
1. Clone/copy the project.
2. Install deps (workspace-local):
   ```sh
   npx pnpm install
   ```
3. Create local env files by copying the examples (then fill values yourself â€” never commit them):
   ```sh
   Copy-Item apps/api/.env.example apps/api/.env
   Copy-Item apps/web/.env.example apps/web/.env
   Copy-Item apps/mobile/.env.example apps/mobile/.env
   ```
4. Fill in the `.env` files with your local values. See each `.env.example` for comments.
5. Start MongoDB locally.
6. Run everything:
   ```sh
   npx pnpm dev
   ```

## Scripts
| Command | Description |
|---|---|
| `npx pnpm dev` | Run all apps in dev mode (turbo) |
| `npx pnpm build` | Build all packages/apps |
| `npx pnpm lint` | Lint all workspaces |
| `npx pnpm typecheck` | TypeScript check all workspaces |
| `npx pnpm test` | Run tests |
| `npx pnpm format` | Format with Prettier |

## Environment variables
See per-app `.env.example` files (placeholders only). **Never commit real secrets.**

## Security
- Secrets only in local `.env` files (gitignored). `.env.example` contains placeholders only.
- Pre-commit hook blocks `.env` commits and runs gitleaks (when installed) + lint-staged.
- See [`docs/SECURITY.md`](docs/SECURITY.md) for the threat model and checklist.

## Documentation
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/SECURITY.md`](docs/SECURITY.md)
- [`docs/API.md`](docs/API.md)
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
- [`CONTRIBUTING.md`](CONTRIBUTING.md)

## License
MIT â€” see [LICENSE](LICENSE).

