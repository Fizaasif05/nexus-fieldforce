# Contributing

## Getting Started

1. **Fork the repository** on GitHub and clone your fork locally.
2. **Install dependencies** at the root and each workspace:
   ```bash
   pnpm install
   ```
3. **Set up environment variables** — copy `.env.example` files to `.env` in each app (`apps/api`, `apps/web`, `apps/mobile`) and fill in the required values (MongoDB URI, JWT secrets, API URLs).
4. **Run the development server**:
   ```bash
   # From the root, start all three fronts in parallel:
   pnpm dev
   ```
   - Web: `http://localhost:5173`
   - API: `http://localhost:4000`
   - Mobile: `npx expo start` (scan QR with Expo Go)

5. **Create a branch** for your feature/fix:
   ```bash
   git checkout -b feature/foo
   ```

## Development Workflow

- **Branches**: Use descriptive names like `feature/checkout`, `bugfix/geofence`, `hotfix/security-patch`.
- **Commit messages**: Follow **Conventional Commits** format:
  ```
  feat: add geofence distance config
  fix: correct mock‑location detection
  docs: update API rate‑limit table
  refactor: simplify shop query
  ```
  The first line must be ≤ 72 characters; optionally add a blank line and a more detailed body.
- **TypeScript**: All new code must type‑check (`pnpm typecheck`). No `any` types unless explicitly documented.
- **ESLint + Prettier**: Run `pnpm lint` and `pnpm format` before committing. The pre‑commit hook runs these automatically; if they fail, fix them before committing.
- **Branching model**: Feature branches are merged via Pull Requests against the `main` branch. Keep the branch up‑to‑date with `main` (`git rebase main`) to minimise merge conflicts.

## Code Style

- **TypeScript strict mode**: `tsconfig.json` has `strict: true`. New types should be fully typed.
- **Function length**: Keep functions under 40 lines if possible; extract helpers for longer logic.
- **Naming**: Use camelCase for variables/functions, PascalCase for components, UPPER_SNAKE_CASE for constants/enums.
- **Imports**: Group imports in this order: 1) React, 2) Third‑party libs, 3) Relative project paths, 4) Local project paths. Separate groups with a blank line.
- **Commenting**: JSDoc for public functions/components; inline comments for tricky logic.

## Project Structure

Where to add new features:

| Feature | Backend (`apps/api`) | Web (`apps/web`) | Mobile (`apps/mobile`) |
|---------|----------------------|------------------|------------------------|
| **New API endpoint** | Add route + controller + service + Zod schema + test | — | — |
| **New web page** | — | Add page component + route + UI | — |
| **New mobile screen** | — | — | Add screen component + Expo Router navigation + styles using `@nexus/ui‑tokens` |
| **New design token** | — | Update `packages/ui‑tokens/src/index.ts` + `tokens.css` | Update mobile `StyleSheet.create()` to use new token |
| **New DB model** | Add Mongoose schema + index + export | — | — |

## Adding a New Feature (End‑to‑End Example)

Suppose you want to add a **"Quick Survey"** feature after a check‑in:

1. **Backend** (`apps/api`):
   - Add a Zod schema `surveySchema` in `src/middleware/validate.ts`.
   - Add a route `POST /visits/:id/survey` in `src/routes/visits.ts` that validates the body with the schema and saves a `survey` field to the Visit doc.
   - Export the new endpoint from `src/lib/api/endpoints.ts`.
2. **Web dashboard** (`apps/web`):
   - Add a **"Survey"** button on the Visit row in the Visits page.
   - Add a small modal with the survey fields (outcome, comments).
   - On submit, call `POST /visits/:id/survey` and refresh the row.
3. **Mobile app** (`apps/mobile`):
   - Add a **"Survey"** FAB on the Post‑check‑in screen.
   - Use the same modal fields; on submit, call the API endpoint.
   - Show a success toast.

## Testing

- **Backend**: `pnpm test` runs `vitest`; write unit tests for services and validation schemas.
- **Frontend**: Use React Testing Library for component tests; use Jest/vitest for utility functions.
- **Manual**: Always test the Happy Path, then the Edge Cases (offline, mock location, wrong role, invalid input).

## Pull Request Process

1. Ensure your branch passes `pnpm lint` and `pnpm typecheck`.
2. Push your branch and open a Pull Request against `main`.
3. Fill the PR template (summary of changes, testing performed, screenshots if UI).
4. A maintainer will review, request changes if needed, and merge once satisfied.
5. After merge, delete your branch.

## Reporting Issues

Use the GitHub **Issues** template:
- **Title**: Clear, concise description (e.g., "Geofence rejects check‑in even within 100 m").
- **Steps to reproduce**: 1. Log in as agent. 2. Open today's route. 3. Tap Check‑in at shop X. 4. Observe error.
- **Expected behavior**: Check‑in should succeed.
- **Actual behavior**: Error message and steps observed.
- **Environment**: Browser/OS, app version, `MONGODB_URI` config (if relevant).
- **Screenshots**: Attach if applicable.

---