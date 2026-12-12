# Contributing to Nexus FieldForce

Thanks for contributing. This is a local-first, security-sensitive project.

## Rules (must follow)
- **Never commit secrets.** `.env` files are gitignored. Only `.env.example` placeholders are committed.
- **Never hardcode** passwords, tokens, API keys, or connection strings.
- **Never run `git commit` or `git push` automatically** in agent workflows; the maintainer commits manually.
- Keep changes scoped. Don't break a working module while building another.
- Read a file fully before editing it. Run lint/typecheck/tests after editing.

## Workflow
1. Create a branch: `feat/<short-name>` / `fix/<short-name>` / `chore/<short-name>`
2. Install deps: `npx pnpm install`
3. Copy `.env.example` files to `.env` locally and fill values (never commit `.env`).
4. Make changes with tests.
5. Run before opening a PR:
   ```sh
   npx pnpm lint
   npx pnpm typecheck
   npx pnpm test
   npx pnpm build
   ```
6. Use **Conventional Commits** for commit messages:
   - `feat: ...`, `fix: ...`, `chore: ...`, `docs: ...`, `test: ...`, `refactor: ...`

## Code standards
- TypeScript strict mode. Avoid `any`; if unavoidable add `// reason: <why>`.
- Validate all external input with Zod (shared schemas in `packages/shared-types`).
- No sensitive data in logs. Use the pino logger with redaction.
- Keep UI consistent with `packages/ui-tokens`.

## Security reporting
Do not open public issues for security vulnerabilities. See `docs/SECURITY.md`.
