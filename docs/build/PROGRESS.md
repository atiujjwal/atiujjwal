# Progress

Updated: 2026-12-20 by session S-004

## Now
- Phase: P0 Foundation (docs/build/phases/P0.md)
- Current task: none; next task P0-05 Adapters (session S-005)
- State: env validation, logger, health routes and migration 0004 done; 339 tests, lint, typecheck, build pass
- Next step: Ujjwal adds the new .env.example entries to .env.local, runs bun db:migrate (0003, 0004), then /next
- Blocked by: none (open, non-blocking: Q-007, Q-008, Q-021, Q-026, Q-035)

## Phase status
| Phase | Status | Tasks done |
| --- | --- | --- |
| P0 Foundation | In progress | 4/13 |

## Known issues (open)
- I-004 In the S-003 Claude session, commands got no database variables (db:migrate reported them missing);
  tests ran against a temporary container with the CI values. .env.local was not opened
- I-002 CLAUDE.md lists "bun test", but tests run with "bun run test" (D-034); CLAUDE.md is unchanged
- I-003 supabase_vector (log collector) keeps restarting on this machine; database unaffected
- DB-006, DB-010, DB-012 code is deferred to the tasks that write that data (D-040)
- I-001 .claude/settings.json has only the ask and deny rules; the PB-14 allow list is Ujjwal's to add (Q-007)

## Environment facts
- Tests: bun run test (Vitest). CI (.github/workflows/ci.yml) has not run yet: nothing pushed
- Repo: github.com/atiujjwal/atiujjwal (PUBLIC, also the GitHub profile repo; keep README.md and .github/workflows/*)
- Checked 2026-12-19: bun 1.4.0, Node 22.13, Git 2.40, Docker client 29.6; GitHub CLI not installed
- Local DB: Docker + bunx supabase start (ports: API 54321, DB 54322, Studio 54323), then bun db:migrate
- .env.local is created by Ujjwal from .env.example (D-041)
- Run Prisma with "bun run prisma" inside packages/db; "bunx prisma" at the root fetches Prisma 8
